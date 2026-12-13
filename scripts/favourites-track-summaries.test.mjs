import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const decades = ['70s', '80s', '90s', '00s', '10s', '20s'];
const pages = new Map(
  await Promise.all(decades.map(async decade => [
    decade,
    await readFile(new URL(`../public/music/faves/${decade}/index.html`, import.meta.url), 'utf8')
  ]))
);
const sharedScript = await readFile(new URL('../public/js/favourites-track-summaries.js', import.meta.url), 'utf8');

function getPageConfig(html) {
  const summary = html.match(/<div id="track-year-summary"([^>]*)>/)?.[1];
  assert.ok(summary, 'page should include the year summary container');
  const startYear = Number(summary.match(/data-start-year="(\d+)"/)?.[1]);
  const categories = summary.match(/data-categories="([^"]+)"/)?.[1]?.split('|');
  const artistSummary = html.match(/<div id="track-artist-summary"([^>]*)>/)?.[1];
  assert.ok(artistSummary, 'page should include the artist summary container');
  const minArtistTracks = Number(artistSummary.match(/data-min-tracks="(\d+)"/)?.[1] ?? 2);
  assert.ok(Number.isInteger(startYear), 'summary should specify its decade start year');
  assert.ok(categories?.length, 'summary should specify its categories');
  return { startYear, categories, minArtistTracks };
}

function getMockCards(html) {
  const combinedList = html
    .slice(html.indexOf('id="top-tracks"'))
    .match(/<ol class="boxed[^"]*">([\s\S]*?)<\/ol>/)?.[1];
  assert.ok(combinedList, 'page should include a combined track list');

  return [...combinedList.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map(([cardHtml]) => {
    const year = cardHtml.match(/<div class="mt-1 text-muted">([\s\S]*?)<\/div>/)?.[1]?.trim();
    const artist = cardHtml.match(/<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1]?.replace(/<[^>]*>/g, '').trim();
    const badges = [...cardHtml.matchAll(/<div class="badge[^"]*">([\s\S]*?)<\/div>/g)]
      .map(([, text]) => ({ textContent: text.replace(/<[^>]*>/g, '').trim() }));
    return {
      querySelectorAll: selector => selector === '.badge' ? badges : [],
      querySelector: selector => {
        if (selector === '.mt-1.text-muted' && year) return { textContent: year };
        if (selector === 'p' && artist) return { textContent: artist };
        return null;
      }
    };
  });
}

function createSummaryContainer(dataset = {}) {
  return {
    dataset,
    children: [],
    appendChild(child) {
      this.children.push(child);
    }
  };
}

function createElement(tagName) {
  return {
    tagName: tagName.toUpperCase(),
    className: '',
    textContent: '',
    children: [],
    attributes: {},
    appendChild(child) { this.children.push(child); },
    setAttribute(name, value) { this.attributes[name] = value; }
  };
}

test('all decade pages load the shared category and year summary script', () => {
  const expectedStartYears = new Map([
    ['70s', 1970],
    ['80s', 1980],
    ['90s', 1990],
    ['00s', 2000],
    ['10s', 2010],
    ['20s', 2020]
  ]);

  for (const [decade, html] of pages) {
    const config = getPageConfig(html);
    assert.equal(config.startYear, expectedStartYears.get(decade));
    assert.equal(config.minArtistTracks, ['80s', '90s', '00s'].includes(decade) ? 3 : 2);
    assert.match(html, /<div id="track-year-summary"/, `${decade} page should include the year summary`);
    assert.match(html, /<div id="track-artist-summary"[^>]*aria-label="Tracks by artist"/, `${decade} page should include artist summary`);
    assert.match(html, /<script src="\.\.\/\.\.\/\.\.\/js\/favourites-track-summaries\.js"><\/script>/);
    assert.match(html, /<div class="track-summaries mb-3">\s*<div id="track-year-summary"[^>]*><\/div>\s*<div id="track-artist-summary"[^>]*><\/div>/, `${decade} should show artists after the table`);
  }
});

test('shared script calculates the configured category and year counts on every decade page', () => {
  assert.doesNotThrow(() => new Function(sharedScript), 'shared summary script should parse');

  for (const [decade, html] of pages) {
    const { startYear, categories, minArtistTracks } = getPageConfig(html);
    const cards = getMockCards(html);
    const yearSummary = createSummaryContainer({ startYear: String(startYear), categories: categories.join('|') });
    const artistSummary = createSummaryContainer({ minTracks: String(minArtistTracks) });
    const document = {
      getElementById: id => ({
        'track-year-summary': yearSummary,
        'track-artist-summary': artistSummary
      })[id],
      querySelectorAll: selector => selector === '#top-tracks ol.boxed > li' ? cards : [],
      createElement
    };
    const warnings = [];
    vm.runInNewContext(sharedScript, {
      document,
      console: { warn: (...args) => warnings.push(args), error: (...args) => warnings.push(args) }
    });

    const expectedCategoryCounts = new Map(categories.map(label => [label, 0]));
    const expectedYearCounts = new Map(Array.from({ length: 10 }, (_, index) => [String(startYear + index), 0]));
    const expectedYearCategories = new Map([...expectedYearCounts.keys(), 'Other / unknown'].map(year => [year, new Map()]));
    const expectedArtistCounts = new Map();
    let otherYears = 0;
    for (const card of cards) {
      const cardCategories = new Set(
        card.querySelectorAll('.badge').map(badge => badge.textContent.toUpperCase().replace(/\*+$/, ''))
      );
      for (const label of cardCategories) {
        if (expectedCategoryCounts.has(label)) {
          expectedCategoryCounts.set(label, expectedCategoryCounts.get(label) + 1);
        }
      }
      const year = card.querySelector('.mt-1.text-muted')?.textContent.match(/^\d{4}\b/)?.[0];
      if (expectedYearCounts.has(year)) expectedYearCounts.set(year, expectedYearCounts.get(year) + 1);
      else otherYears++;
      const yearCategories = expectedYearCategories.get(expectedYearCounts.has(year) ? year : 'Other / unknown');
      for (const label of cardCategories) yearCategories.set(label, (yearCategories.get(label) || 0) + 1);
      const credit = card.querySelector('p')?.textContent.trim();
      if (credit) {
        new Set(credit.split(',').map(artist => artist.trim())).forEach(artist => {
          if (artist) expectedArtistCounts.set(artist, (expectedArtistCounts.get(artist) || 0) + 1);
        });
      }
    }

    const table = yearSummary.children[0];
    assert.equal(table.className, 'table table-striped table-hover track-year-table');
    assert.equal(table.attributes['aria-label'], 'Tracks by year and category');
    assert.equal(table.children.length, 2, 'table should contain only a header and body, with no caption');
    const header = table.children[0].children[0];
    const rows = table.children[1].children;
    const tableCategories = ['HIT SINGLE', 'INSTRUMENTAL', 'NON-HIT SINGLE', 'NON-SINGLE',
      categories.find(label => label === 'REMIX' || label === 'REMIX / EDIT')];
    assert.equal(header.children.length, 8, `${decade} table should have eight columns`);
    assert.deepEqual(header.children.map(cell => cell.textContent),
      ['Year', 'HIT SINGLES', 'INSTRUMENTALS', 'NON-HIT SINGLES', 'NON-SINGLES',
        tableCategories[4] === 'REMIX / EDIT' ? 'REMIXES / EDITS' : tableCategories[4] ? 'REMIXES' : '', 'Year total', 'Tracks']);
    assert.equal(rows[0].children[0].textContent, 'Total');
    assert.equal(Number(rows[0].children[6].textContent), cards.length);
    assert.equal(rows[0].children[7].children.length, 0, `${decade} totals row should not include dots`);
    tableCategories.forEach((category, index) => {
      const badge = rows[0].children[index + 1].children[0];
      if (category) assert.equal(Number(badge.textContent), expectedCategoryCounts.get(category));
      else assert.equal(badge, undefined);
    });
    assert.deepEqual(
      rows.slice(1).map(row => [row.children[0].textContent, Number(row.children[6].textContent), row.children[7].children[0].children.length]),
      [
        ...[...expectedYearCounts].map(([year, count]) => [year, count, count]),
        ...(otherYears ? [['Other / unknown', otherYears, otherYears]] : [])
      ],
      `${decade} year totals should reflect its combined list`
    );
    for (const row of rows) {
      assert.equal(row.className, 'track-year-row');
      assert.equal(row.children.length, 8);
      if (row.children[0].textContent !== 'Total') {
        const breakdown = expectedYearCategories.get(row.children[0].textContent);
        tableCategories.forEach((category, index) => {
          const badge = row.children[index + 1].children[0];
          if (category) {
            assert.equal(Number(badge.textContent), breakdown.get(category) || 0);
            assert.ok(badge.className.includes('badge-sm'));
          } else assert.equal(badge, undefined);
        });
      }
      if (row.children[0].textContent === 'Total') continue;
      const dots = row.children[7].children[0];
      assert.equal(dots.attributes['aria-hidden'], 'true');
      assert.ok(dots.children.every(dot =>
        dot.className === 'track-year-dot' && dot.children.length > 0 &&
        dot.children.every(segment => segment.className.startsWith('track-year-dot-segment '))
      ));
    }
    const artistsByCount = new Map();
    [...expectedArtistCounts]
      .filter(([, count]) => count >= minArtistTracks)
      .sort(([artistA, countA], [artistB, countB]) => countB - countA || artistA.localeCompare(artistB))
      .forEach(([artist, count]) => {
        if (!artistsByCount.has(count)) artistsByCount.set(count, []);
        artistsByCount.get(count).push(artist);
      });
    const [heading, ...artistRows] = artistSummary.children;
    assert.equal(heading.tagName, 'H3');
    assert.equal(heading.className, 'fs-6');
    assert.equal(heading.textContent, 'Most tracks per artist');
    assert.deepEqual(
      artistRows.map(row => [Number(row.children[0].textContent), row.children[1].textContent]),
      [...artistsByCount].map(([count, artists]) => [count, artists.join('; ')]),
      `${decade} artist counts should reflect its combined list`
    );
    assert.ok(artistRows.every(row => row.className === 'track-artist-row'));
    assert.ok(artistRows.every(row => row.children[0].className === 'track-artist-count shade-50'));
    assert.ok(artistRows.every(row => row.children[1].className === 'track-artist-names'));
    const missingYears = cards.filter(card =>
      !card.querySelector('.mt-1.text-muted')?.textContent.match(/^\d{4}\b/)
    ).length;
    const missingArtists = cards.filter(card => !card.querySelector('p')?.textContent.trim()).length;
    assert.equal(warnings.length, missingYears + missingArtists, `${decade} should only warn about missing years or artists`);
    assert.equal(warnings.filter(([message]) => message === 'Missing or invalid track year:').length, missingYears);
    assert.equal(warnings.filter(([message]) => message === 'Missing track artist:').length, missingArtists);
  }
});

test('artists with the same count share a text row and year dots match the count', () => {
  const yearSummary = createSummaryContainer({ startYear: '1980', categories: 'HIT SINGLE' });
  const artistSummary = createSummaryContainer();
  const cards = ['Zebra', 'Alpha', 'Zebra', 'Alpha', 'Zebra', 'Alpha', 'Other', 'Other', 'Once'].map(artist => ({
    querySelectorAll: () => [{ textContent: 'HIT SINGLE' }],
    querySelector: selector => ({ textContent: selector === 'p' ? artist : '1980' })
  }));
  const document = {
    getElementById: id => ({
      'track-year-summary': yearSummary,
      'track-artist-summary': artistSummary
    })[id],
    querySelectorAll: () => cards,
    createElement
  };
  vm.runInNewContext(sharedScript, { document, console });
  assert.deepEqual(artistSummary.children.slice(1).map(row => row.children.map(child => child.textContent)), [['3', 'Alpha; Zebra'], ['2', 'Other']]);
  const rows = yearSummary.children[0].children[1].children;
  assert.equal(rows[1].children[7].children[0].children.length, 9);
  assert.equal(rows[2].children[7].children[0].children.length, 0);
});

test('year dots are sorted by category and split for multiple categories', () => {
  const yearSummary = createSummaryContainer({
    startYear: '1970',
    categories: 'HIT SINGLE|NON-HIT SINGLE|INSTRUMENTAL|TBC'
  });
  const artistSummary = createSummaryContainer();
  const cards = [
    ['NON-HIT SINGLE'],
    ['INSTRUMENTAL'],
    ['INSTRUMENTAL', 'HIT SINGLE'],
    ['HIT SINGLE'],
    ['TBC'],
    ['NON-HIT SINGLE', 'INSTRUMENTAL'],
    ['INSTRUMENTAL']
  ].map(labels => ({
    querySelectorAll: () => labels.map(textContent => ({ textContent })),
    querySelector: selector => ({ textContent: selector === 'p' ? 'Artist' : '1970' })
  }));
  const document = {
    getElementById: id => ({
      'track-year-summary': yearSummary,
      'track-artist-summary': artistSummary
    })[id],
    querySelectorAll: () => cards,
    createElement
  };
  vm.runInNewContext(sharedScript, { document, console });
  const row = yearSummary.children[0].children[1].children[1];
  assert.equal(row.children[6].textContent, '7');
  assert.deepEqual(row.children[7].children[0].children.map(dot => dot.children.map(segment => segment.className)), [
    ['track-year-dot-segment hue-spinlite'],
    ['track-year-dot-segment hue-spinlite', 'track-year-dot-segment hue-emerlite'],
    ['track-year-dot-segment hue-emerlite'],
    ['track-year-dot-segment hue-emerlite'],
    ['track-year-dot-segment hue-emerlite', 'track-year-dot-segment hue-tanglite'],
    ['track-year-dot-segment hue-tanglite'],
    ['track-year-dot-segment track-year-dot-unknown']
  ]);
  assert.equal(row.children[2].children[0].textContent, '4');
});
