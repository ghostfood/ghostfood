(() => {
  'use strict';

  const years = Array.from({ length: 20 }, (_, i) =>
    String((2009 - i) % 100).padStart(2, '0'));
  const completeYears = new Set(['09', '08', '06', '00', '97', '96', '95', '94', '93', '92', '91', '90']);
  // Original and revised release years are curated from each mix's About section.
  const releases = {
    '90': ['2005', '2010'], '91': ['2005', '2010'],
    '92': ['2006', '2010'], '93': ['2006', '2010'],
    '94': ['2007', '2011'], '95': ['2007', '2011'],
    '96': ['2008', '2011–12'], '97': ['2012', '—'],
    '98': ['2013', '—'], '99': ['2014', '—'],
    '00': ['2009', '—'], '01': ['2015', '—'],
    '02': ['2016', '—'], '03': ['2016', '—'],
    '04': ['2004', '—'], '05': ['2005', '2011'],
    '06': ['2006', '2010'], '07': ['2007', '—'],
    '08': ['2008', '2011'], '09': ['2009', '—']
  };
  const clean = value => value.replace(/\s+/g, ' ').trim();
  const artistKey = name => clean(name).toLowerCase();
  const artistAliases = new Map([
    ['!!!', '!!! (Chk Chk Chk)'],
    ['vybz cartel', 'Vybz Kartel'],
    ['beyonce', 'Beyoncé'],
    ['captain hollywood', 'Captain Hollywood Project'],
    ['air france with roos', 'Roos'],
    ['chemical brothers', 'The Chemical Brothers'],
    ['the chemical brothers', 'The Chemical Brothers'],
    ['aka dust brothers', 'The Chemical Brothers']
  ]);

  function canonicalArtist(name) {
    const artist = clean(name);
    return artistAliases.get(artistKey(artist)) || artist;
  }

  function numericSortValue(value) {
    const match = String(value).match(/^\s*(\d+(?:\.\d+)?)(?:\+|–\d+)?\s*$/);
    return match ? Number(match[1]) : -Infinity;
  }

  function splitGuests(value) {
    return value.split(/\s*(?:,| & | and )\s*/i).map(clean).filter(Boolean);
  }

  function trackArtists(title, credit) {
    const artists = [];
    const guestPattern = /\(?\s*\b(?:ft\.?|feat\.?|featuring)\s+([^)]*)\)?/i;
    const guest = credit.match(guestPattern);
    if (guest) artists.push(...splitGuests(guest[1]));
    const lead = clean(credit.replace(guestPattern, '').replace(/\((?!\s*aka\b)[^)]*\)/gi, ''));
    if (lead && !/^(?:various artists|coming real soon!?)$/i.test(lead)) {
      const versus = lead.split(/\s+vs\.?\s+/i);
      for (const part of versus) {
        if (/^a homeboy,\s*a hippie\s+(?:&|and)\s+a funki dred$/i.test(part)) {
          artists.push('A Homeboy, A Hippie & A Funki Dred');
          continue;
        }
        const inlineAliasCollaboration = /\baka\b/i.test(part) && !part.includes('(')
          ? part.split(/\s+&\s+/)
          : [];
        if (inlineAliasCollaboration.length === 2 && inlineAliasCollaboration.every(name => /\s/.test(name))) {
          artists.push(...inlineAliasCollaboration);
        } else {
          artists.push(part);
        }
      }
    }

    for (const featured of title.matchAll(/\(\s*(?:ft\.?|feat\.?|featuring)\s+([^)]*)\)/gi)) {
      artists.push(...splitGuests(featured[1]));
    }

    const mixes = title.split(/\s+[-–—]\s+|\s*\/\s*|[()]/);
    for (const mix of mixes) {
      const match = clean(mix).match(/^(.+?)\s+(?:remix|instrumental mix)\b/i);
      if (!match) continue;
      const name = clean(match[1]);
      if (!/^(?:original|radio|extended|club|vocal|dub|instrumental|the|new|full|edit|album|alternative|remix|acapella|mcs|['’]\d{2})$/i.test(name)) {
        artists.push(name);
      }
    }
    return [...new Set(artists.map(canonicalArtist).filter(Boolean))];
  }

  function resolveMixArtists(mixes) {
    const aliases = new Map();
    const names = new Map();
    for (const mix of mixes) {
      for (const track of mix.artistCredits) {
        for (const name of track) {
          const match = name.match(/^(.+?)\s+(?:\(\s*aka\s+(.+?)\s*\)|aka\s+(.+))$/i);
          if (!match) continue;
          const base = canonicalArtist(match[1]);
          const alias = clean(match[2] || match[3]);
          const key = artistKey(base);
          const preferred = `${base} (aka ${alias})`;
          const previous = aliases.get(key);
          if (previous && artistKey(previous) !== artistKey(preferred)) {
            throw new Error(`Conflicting aliases for ${base}: ${previous} and ${preferred}`);
          }
          aliases.set(key, preferred);
        }
      }
    }
    const resolve = name => {
      const artist = canonicalArtist(name);
      const match = artist.match(/^(.+?)\s+(?:\(\s*aka\s+(.+?)\s*\)|aka\s+(.+))$/i);
      return aliases.get(artistKey(match ? match[1] : artist)) || artist;
    };
    for (const mix of mixes) {
      for (const track of mix.artistCredits) {
        for (const name of track) {
          const resolved = resolve(name);
          names.set(artistKey(resolved), resolved);
          const match = resolved.match(/^(.+?)\s+\(aka\s+.+\)$/i);
          if (match) names.set(artistKey(match[1]), resolved);
        }
      }
    }
    for (const mix of mixes) {
      mix.artists = new Map();
      for (const track of mix.artistCredits) {
        const artists = new Set();
        for (const credit of track) {
          const name = resolve(credit);
          const parts = name.split(/\s+&\s+/);
          const individuals = parts.length === 2 && !/\baka\b/i.test(name)
            ? parts.map(part => names.get(artistKey(resolve(part))))
            : [];
          if (individuals.length === 2 && individuals.every(Boolean)) {
            individuals.forEach(artist => artists.add(artist));
          } else {
            artists.add(names.get(artistKey(name)));
          }
        }
        for (const artist of artists) mix.artists.set(artist, (mix.artists.get(artist) || 0) + 1);
      }
    }
  }

  function readTrack(track) {
    const title = track.cloneNode(true);
    title.querySelectorAll('.extract-badge, .year-badge, .debut-badge').forEach(node => node.remove());
    const item = track.parentElement.cloneNode(true);
    item.querySelectorAll('.tracktitle, .debut-badge, .extract-badge, .year-badge').forEach(node => node.remove());
    if (/^\s*various artists\s+including/i.test(item.textContent)) {
      item.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
      return item.textContent.split('\n').slice(1).flatMap(line => {
        const parts = line.split(/\s+-\s+/);
        return parts.length > 1 ? trackArtists(parts.slice(1).join(' - '), parts[0]) : [];
      });
    }
    return trackArtists(clean(title.textContent), clean(item.textContent));
  }

  function statistic(doc, expression) {
    const item = [...doc.querySelectorAll('aside li')].find(li =>
      li.querySelector(':scope > .mix-figure') && expression.test(clean(li.textContent)));
    return item ? clean(item.querySelector(':scope > .mix-figure').textContent) : '—';
  }

  function earlierTrackCount(doc, sections) {
    const published = statistic(doc, /tracks originally released before this year/i);
    if (published !== '—') return published;
    const count = sections.flatMap(section => [...section.querySelectorAll('.tracktitle')])
      .filter(track => track.querySelector('.year-badge')).length;
    return `${count}+`;
  }

  function readMix(year, html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const sections = [...doc.querySelectorAll('section.tab-pane')];
    if (!sections.length || !doc.querySelector('aside')) {
      throw new Error(`Ultramix ${year} has no readable chapters or statistics`);
    }
    const artistCredits = sections.flatMap(section => [...section.querySelectorAll('.tracktitle')])
      .map(readTrack);
    const durations = sections.map(section => {
      const values = [...section.querySelectorAll('.mixdata .mix-figure')].map(node => Number(clean(node.textContent)));
      return values.length === 2 && values.every(Number.isFinite) ? values[0] * 60 + values[1] : 0;
    });
    const card = document.querySelector(`a.card[href="${year}.html"]`);
    if (!card) throw new Error(`The Ultramix ${year} card is missing`);
    const figures = [...card.querySelectorAll('.mix-figure')].map(node => clean(node.textContent));
    if (figures.length !== 3) throw new Error(`The Ultramix ${year} card has unexpected figures`);
    const minutes = figures[1] === '00' && durations.every(Boolean)
      ? String(Math.floor(durations.reduce((sum, duration) => sum + duration, 0) / 60))
      : figures[1];
    return {
      year, artistCredits, chapters: figures[0], minutes, tracks: figures[2],
      debuts: statistic(doc, /debuting artists/i),
      numberOne: statistic(doc, /UK number one hit singles/i),
      topForty: statistic(doc, /UK top 40 (?:hit )?singles/i),
      earlier: earlierTrackCount(doc, sections),
      returning: statistic(doc, /artists re-appearing from the previous year/i)
    };
  }

  function text(value) {
    const element = document.createElement('span');
    element.textContent = value;
    return element.innerHTML;
  }

  function artistRowsFor(mixes) {
    const names = [...new Set(mixes.flatMap(mix => [...mix.artists.keys()]))]
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    return names.map(name => {
      const counts = mixes.map(mix => mix.artists.get(name) || 0);
      return [name, counts.reduce((total, count) => total + count, 0), ...counts];
    });
  }

  function statisticsTotal(values) {
    let total = 0;
    let incomplete = false;
    for (const value of values) {
      const figure = String(value).trim();
      if (figure === '—') {
        incomplete = true;
        continue;
      }
      if (!/^\d+\+?$/.test(figure)) throw new Error(`Invalid statistic for total: ${figure}`);
      total += Number(figure.replace(/\+$/, ''));
      incomplete ||= figure.endsWith('+');
    }
    return incomplete ? `${total}+` : total;
  }

  function initialiseTable(selector, data, yearColours, yearBackgrounds, { hasTotal = false, ...options } = {}) {
    const table = document.querySelector(selector);
    const header = table.querySelector('thead tr');
    for (const year of years) {
      const th = document.createElement('th');
      th.scope = 'col';
      const label = document.createElement('span');
      label.className = 'ultramix-year-label';
      label.textContent = year;
      th.append(label);
      th.style.setProperty('--ultramix-year-colour', yearColours[year]);
      th.style.setProperty('--ultramix-year-background', yearBackgrounds[year]);
      th.classList.add('ultramix-year-heading');
      header.append(th);
    }
    $(table).DataTable({
      data,
      columns: Array.from({ length: 1 + years.length + Number(hasTotal) }, (_, index) => ({
        type: index === 0 ? 'string' : 'ultramix-number',
        orderable: true,
        render: index === 0 ? (value, type) => type === 'display' ? text(value) : value : undefined,
        createdCell: index === 0 ? undefined : (cell, value) => {
          cell.classList.toggle('text-muted', value === 0 || value === '0');
        }
      })),
      ordering: true,
      scrollX: true,
      scrollXInner: hasTotal ? '1520px' : '1460px',
      autoWidth: false,
      deferRender: true,
      dom: 'lfrtip',
      lengthMenu: [[25, 50, 100, 200, -1], [25, 50, 100, 200, 'All']],
      pageLength: 25,
      ...options
    });
  }

  function main() {
    const status = document.querySelector('#ultramix-tables-status');
    try {
      if (!window.jQuery || !$.fn.DataTable) throw new Error('The table library could not be loaded');
      $.fn.dataTable.ext.type.order['ultramix-number-pre'] = numericSortValue;
      const sources = window.ultramixTableSources;
      if (!sources) throw new Error('The mix data could not be loaded');
      const yearColours = window.ultramixYearColours;
      if (!yearColours) throw new Error('The mix year colours could not be loaded');
      const yearBackgrounds = window.ultramixYearBackgrounds;
      if (!yearBackgrounds) throw new Error('The mix year backgrounds could not be loaded');
      const mixes = years.map(year => {
        if (typeof sources[year] !== 'string') throw new Error(`The Ultramix ${year} data is missing`);
        if (!/^#[0-9a-f]{3,8}$/i.test(yearColours[year] || '')) throw new Error(`The Ultramix ${year} menu colour is missing or invalid`);
        if (!/^#[0-9a-f]{3,8}$/i.test(yearBackgrounds[year] || '')) throw new Error(`The Ultramix ${year} menu background is missing or invalid`);
        return readMix(year, sources[year]);
      });
      resolveMixArtists(mixes);
      const criteria = [
        ['Complete', mix => completeYears.has(mix.year) ? 'Yes' : 'No'],
        ['Re-edited release', mix => releases[mix.year][1]],
        ['First release', mix => releases[mix.year][0]],
        ['Chapters', mix => mix.chapters, true],
        ['Minutes', mix => mix.minutes, true],
        ['Tracks', mix => mix.tracks, true],
        ['Artists', mix => mix.artists.size, true],
        ['Artist debuts', mix => mix.debuts, true],
        ['Appearances (by artist)', mix => Math.max(0, ...mix.artists.values())],
        ['UK #1 hits', mix => mix.numberOne, true],
        ['UK Top 40 hits', mix => mix.topForty, true],
        ['Tracks from previous year(s)', mix => mix.earlier, true],
        ['Artists re-appearing', (mix, index) => {
          if (mix.returning !== '—') return mix.returning;
          const previous = mixes[index + 1];
          return previous ? [...mix.artists.keys()].filter(name => previous.artists.has(name)).length : '—';
        }]
      ];
      const statistics = criteria.map(([label, value, includeTotal]) => {
        const values = mixes.map(value);
        return [label, includeTotal ? statisticsTotal(values) : '—', ...values];
      });
      const artistRows = artistRowsFor(mixes);
      initialiseTable('#ultramix-statistics', statistics, yearColours, yearBackgrounds, { hasTotal: true, order: [], paging: false, searching: false, info: false, dom: 't' });
      initialiseTable('#ultramix-artists', artistRows, yearColours, yearBackgrounds, { hasTotal: true, order: [[0, 'asc']], pageLength: 50, dom: 'lfr<"ultramix-artists-top-pagination"p>t<"ultramix-artists-footer"ip>' });
      status.textContent = '';
    } catch (error) {
      console.error('Unable to build Ultramix tables:', error);
      status.textContent = `Unable to load the tables: ${error.message}. Please reload the page.`;
      status.setAttribute('role', 'alert');
    }
  }

  main();
})();
