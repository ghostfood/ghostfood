import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Time Zones links each decade to its available favourites tabs', async () => {
  const html = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const section = html.match(/<section\b[^>]*id="timezones"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(section);
  const groups = [...section.matchAll(/<div class="row pb-4" aria-label="(\d{4}s) Time Zones">([\s\S]*?)(?=<div class="row pb-4" aria-label=|<\/section>|$)/g)];
  assert.deepEqual(groups.map(group => group[1]), ['2020s', '2010s', '2000s', '1990s', '1980s', '1970s']);
  const hitsTabs = {
    '2000s': ['favourites0509', 'favourites0004'],
    '1990s': ['favourites9599', 'favourites9094'],
    '1980s': ['favourites8589', 'favourites8084']
  };
  for (const [, decade, group] of groups) {
    assert.ok(group.includes(`<h4>The ${decade}</h4>`));
    const cards = [...group.matchAll(/<div class="col-12 col-sm-6 col-md-4">\s*<a\b([^>]*)>([\s\S]*?)<\/a>\s*<\/div>/g)];
    assert.equal(cards.length, 6, `${decade} should have six cards`);
    const year = Number(decade.slice(0, 4));
    const shortDecade = decade.slice(2);
    const hits = hitsTabs[decade] ?? [null, null];
    const index = year <= 2000 ? 'atoz' : null;
    const expected = [
      [`100 Favourite Tracks<br>${year}-${year + 9}`, 'top-tracks'],
      [`Favourites by category<br>${year}-${year + 9}`, 'categories'],
      [`100 Favourite Hits<br>${year + 5}-${year + 9}`, hits[0]],
      [`100 Favourite Hits<br>${year}-${year + 4}`, hits[1]],
      [`A-Z Index of Tracks<br>${year}-${year + 4}`, index],
      [`${year === 1980 ? 'An' : 'A'} ${shortDecade}<br>Big Dig`, 'abigdig']
    ];
    const page = (await readFile(new URL(`../public/music/faves/${shortDecade}/index.html`, import.meta.url), 'utf8'))
      .replace(/<!--[\s\S]*?-->/g, '');
    cards.forEach(([, attributes, content], index) => {
      const [title, tab] = expected[index];
      assert.match(attributes, /class="card box-pictorial"/);
      assert.match(content, /class="box-pictorial-bg bg-music-0000"/);
      assert.match(content, /class="card-img-overlay content-caption start-0 top-0 p-2"/);
      assert.ok(content.includes(`<div class="subject-title">${title}</div>`), `${decade} card ${index + 1} title`);
      if (tab) {
        assert.ok(attributes.includes(`href="/music/faves/${shortDecade}/#${tab}"`));
        assert.doesNotMatch(attributes, /aria-disabled/);
        assert.doesNotMatch(content, /Coming soon/);
        assert.match(page, new RegExp(`<a\\b[^>]*href="#${tab}"[^>]*data-toggle="tab"`));
        assert.match(page, new RegExp(`<div\\b[^>]*class="[^"]*\\btab-pane\\b[^"]*"[^>]*id="${tab}"`));
      } else {
        assert.doesNotMatch(attributes, /\bhref=/);
        assert.match(attributes, /role="link" aria-disabled="true"/);
        assert.ok(content.includes('Coming soon'));
      }
    });
  }
});

test('Time Zones pictorial backgrounds omit the extra legacy overlay', async () => {
  const css = await readFile(new URL('../public/css/ghostfood-music-2018.css', import.meta.url), 'utf8');
  assert.match(css, /#timezones\s+\.box-pictorial-bg\.bg-music-0000::before\s*,\s*#music-collections\s+\.box-pictorial-bg\.bg-music-0000::before\s*\{\s*content:\s*none\s*;/);
});
