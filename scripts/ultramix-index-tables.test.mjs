import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { execFileSync } from 'node:child_process';

const scriptUrl = new URL('../public/ultramix/js/index-tables.js', import.meta.url);
const htmlUrl = new URL('../public/ultramix/index.html', import.meta.url);

async function helpers(globals = {}) {
  const script = await readFile(scriptUrl, 'utf8');
  const exposed = script.replace('  main();', '  globalThis.helpers = { years, completeYears, releases, trackArtists, resolveMixArtists, numericSortValue, artistRowsFor, statisticsTotal, earlierTrackCount, initialiseTable };');
  assert.notEqual(exposed, script);
  const context = { console, Set, Map, ...globals };
  runInNewContext(exposed, context);
  return context.helpers;
}

test('the index provides two tables, local DataTables assets and a provisional-data notice', async () => {
  const html = await readFile(htmlUrl, 'utf8');
  assert.match(html, /id="ultramix-statistics"/);
  assert.match(html, /id="ultramix-artists"/);
  assert.match(html, /js\/jquery\.dataTables\.min\.js/);
  assert.match(html, /js\/index-table-sources\.js/);
  assert.match(html, /Provisional counts from the published chapter tracklists/);
  assert.match(html, /zero means none were identified/);
});

test('the index heading has a font-relative accent matching the card shape', async () => {
  const [html, css, shared] = await Promise.all([
    readFile(htmlUrl, 'utf8'),
    readFile(new URL('../public/ultramix/css/index-navigation.css', import.meta.url), 'utf8'),
    readFile(new URL('../public/ultramix/css/ultramix.css', import.meta.url), 'utf8'),
  ]);
  assert.match(html, /<h1\b[^>]*>Ultram<span class="ultramix-heading-i">ix<\/span><\/h1>/);
  assert.match(css, /\.ultramix-heading-i::before\s*\{[^}]*width:\s*\.211em;[^}]*height:\s*\.553em;[^}]*border-radius:\s*0 \.263em \.263em 0;[^}]*transform:\s*skew\(-10deg,\s*0deg\)/);
  assert.match(shared, /\.card-title \.card-title-i::before\s*\{[^}]*border-radius:\s*0 10px 10px 0;[^}]*transform:\s*skew\(-10deg,\s*0deg\)/);
});

test('heading accent cycles through all card colours chronologically', async () => {
  const [css, generated] = await Promise.all([
    readFile(new URL('../public/ultramix/css/index-navigation.css', import.meta.url), 'utf8'),
    readFile(new URL('../public/ultramix/css/index-card-colours.css', import.meta.url), 'utf8'),
  ]);
  assert.match(css, /animation:\s*ultramix-heading-colours 20s linear infinite/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.ultramix-heading-i::before\s*\{\s*animation:\s*none;/);
  const keyframes = generated.match(/@keyframes ultramix-heading-colours\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.ok(keyframes);
  for (let i = 0; i < 20; i++) {
    const year = String((1990 + i) % 100).padStart(2, '0');
    const colour = generated.match(new RegExp(`a\\.card\\[href="${year}\\.html"\\][^}]*--card-year-background:\\s*(#[0-9a-f]+)`, 'i'))?.[1];
    assert.ok(colour);
    assert.ok(keyframes.includes(`${i * 5}% { background-color: ${colour}; }`));
  }
  const first = generated.match(/a\.card\[href="90\.html"\][^}]*--card-year-background:\s*(#[0-9a-f]+)/i)?.[1];
  assert.ok(keyframes.includes(`100% { background-color: ${first}; }`));
  assert.ok(generated.includes(`--heading-accent-colour: ${first};`));
});

test('index navigation links to both table headings without tab-widget behaviour', async () => {
  const html = await readFile(htmlUrl, 'utf8');
  const css = await readFile(new URL('../public/ultramix/css/index-navigation.css', import.meta.url), 'utf8');
  const nav = html.match(/<nav class="[^"]*\bultramix-index-nav\b[^"]*"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav);
  assert.match(html, /href="css\/index-navigation\.css"/);
  assert.match(css, /\.ultramix-index-nav\s*\{[^}]*background-color:\s*transparent\s*;/);
  assert.match(html, /<nav class="[^"]*\bd-flex\b[^"]*\bflex-wrap\b[^"]*\bjustify-content-center\b[^"]*\bgap-3\b/);
  assert.match(nav, /<a class="fw-bold fst-italic fs-5" href="#mix-statistics-heading">[^<]+<\/a>/);
  assert.match(nav, /<a class="fw-bold fst-italic fs-5" href="#artist-appearances-heading">[^<]+<\/a>/);
  assert.doesNotMatch(nav, /role="tab|data-bs-toggle/);
  for (const id of ['mix-statistics-heading', 'artist-appearances-heading']) {
    assert.match(html, new RegExp(`<h2 id="${id}"`));
  }
});

test('every index card displays its year in a coloured circle', async () => {
  const [html, css] = await Promise.all([
    readFile(htmlUrl, 'utf8'),
    readFile(new URL('../public/ultramix/css/index-card-colours.css', import.meta.url), 'utf8'),
  ]);
  assert.match(html, /href="css\/index-card-colours\.css"/);
  for (let i = 0; i < 20; i++) {
    const year = String((1990 + i) % 100).padStart(2, '0');
    assert.match(html, new RegExp(`<a href="${year}\\.html" class="card\\b[\\s\\S]*?<h3 class="card-title p-0"><span>(?:Ultra|Popti)m<span class="card-title-i">ix</span></span> <span class="card-year">${year}</span></h3>`));
    assert.match(css, new RegExp(`a\\.card\\[href="${year}\\.html"\\] \\{ --card-heading-colour: #[0-9a-f]+; --card-year-colour: #[0-9a-f]+; --card-year-background: #[0-9a-f]+; \\}`, 'i'));
  }
  assert.match(html, /h3\.card-title\s*\{[^}]*letter-spacing:\s*-\.06em;/);
  assert.match(html, /\.card-title\s*>\s*span:first-child\s*\{[^}]*z-index:\s*2;/);
  assert.match(html, /\.card-title \.card-title-i::before\s*\{[^}]*width:\s*11px;[^}]*background-color:\s*var\(--card-year-background\);/);
  assert.match(html, /\.card-title \.card-year\s*\{[^}]*box-sizing:\s*border-box;[^}]*left:\s*-12px;[^}]*padding-right:\s*12px;/);
  assert.match(html, /\.card-title \.card-year::before\s*\{[^}]*z-index:\s*-1;[^}]*left:\s*8px;[^}]*border-radius:\s*50%;[^}]*background-color:\s*var\(--card-year-background\);/);
});

test('scrolling table headers are not stretched by the global table minimum height', async () => {
  const css = await readFile(new URL('../public/ultramix/css/index-navigation.css', import.meta.url), 'utf8');
  assert.match(css, /\.ultramix-table\s+table\.dataTable\s*\{[^}]*min-height:\s*0\s*;/);
});

test('scrolling table headers and bodies have no separating margins', async () => {
  const css = await readFile(new URL('../public/ultramix/css/index-navigation.css', import.meta.url), 'utf8');
  assert.match(css, /\.ultramix-table\s+\.dataTables_wrapper\s+\.dataTables_scrollHead,\s*\.ultramix-table\s+\.dataTables_wrapper\s+\.dataTables_scrollBody\s*\{\s*margin:\s*0\s*;/);
});

test('first columns have a fixed 150px width without the responsive table minimum', async () => {
  const css = await readFile(new URL('../public/ultramix/css/index-navigation.css', import.meta.url), 'utf8');
  assert.match(css, /\.table-responsive\s+\.ultramix-table\s+table\.dataTable\s*\{[^}]*min-width:\s*0\s*;/);
  const rule = css.match(/\.ultramix-table table\.dataTable td:first-child\s*\{([^}]*)\}/)?.[1];
  assert.ok(rule);
  assert.match(rule, /box-sizing:\s*border-box/);
  assert.match(rule, /width:\s*150px\s*!important/);
  assert.match(rule, /min-width:\s*150px/);
  assert.match(rule, /max-width:\s*150px/);
  assert.match(css, /\.ultramix-table table\.table\.dataTable > thead tr:first-child > th:not\(:first-child\)\s*\{[^}]*max-width:\s*60px/);
});

test('year columns use fixed centred 60px cells', async () => {
  const css = await readFile(new URL('../public/ultramix/css/index-navigation.css', import.meta.url), 'utf8');
  const rule = css.match(/\.ultramix-table table\.dataTable td:not\(:first-child\)\s*\{([^}]*)\}/)?.[1];
  assert.ok(rule);
  assert.match(rule, /width:\s*60px\s*!important/);
  assert.match(rule, /box-sizing:\s*border-box/);
  assert.match(rule, /text-align:\s*center/);
});

test('artists info and pagination share a responsive footer without changing statistics controls', async () => {
  const script = await readFile(scriptUrl, 'utf8');
  const css = await readFile(new URL('../public/ultramix/css/index-navigation.css', import.meta.url), 'utf8');
  assert.match(script, /initialiseTable\('#ultramix-artists'.*pageLength:\s*50,\s*dom:\s*'lfr<"ultramix-artists-top-pagination"p>t<"ultramix-artists-footer"ip>'/);
  assert.match(css, /#ultramix-artists_wrapper\s+\.ultramix-artists-top-pagination\s*\{[^}]*clear:\s*both;[^}]*display:\s*flow-root;/);
  assert.match(script, /initialiseTable\('#ultramix-statistics'.*searching:\s*false,\s*info:\s*false,\s*dom:\s*'t'/);
  assert.match(css, /@media\s*\(min-width:\s*768px\)\s*\{\s*#ultramix-artists_wrapper\s+\.ultramix-artists-footer\s*\{[^}]*display:\s*flex/);
  assert.match(css, /#ultramix-artists_wrapper\s+\.ultramix-artists-footer\s+\.dataTables_paginate\s*\{[^}]*width:\s*auto/);
});

test('both tables enable sorting on every column and use numeric ordering for totals and years', async () => {
  const options = [];
  const table = { querySelector: () => ({ append() {} }) };
  const document = { querySelector: () => table, createElement: () => ({ append() {}, style: { setProperty() {} }, classList: { add() {} } }) };
  const $ = () => ({ DataTable: settings => options.push(settings) });
  const { initialiseTable } = await helpers({ document, $ });
  initialiseTable('#ultramix-statistics', [], {}, {}, { hasTotal: true, order: [], paging: false, dom: 'ftip' });
  initialiseTable('#ultramix-artists', [], {}, {}, { hasTotal: true, order: [[0, 'asc']] });
  for (const settings of options) {
    assert.equal(settings.ordering, true);
    assert.equal(settings.scrollXInner, '1520px');
    assert.equal(settings.columns.length, 22);
    assert.ok(settings.columns.every(column => column.orderable));
    assert.equal(settings.columns[0].type, 'string');
    assert.ok(settings.columns.slice(1).every(column => column.type === 'ultramix-number'));
  }
});

test('statistics totals preserve incomplete figures and reject invalid values', async () => {
  const { statisticsTotal } = await helpers();
  assert.equal(statisticsTotal(['12', 3, '0']), 15);
  assert.equal(statisticsTotal(['12+', '3', 0]), '15+');
  assert.equal(statisticsTotal(['12', '—', 3]), '15+');
  assert.throws(() => statisticsTotal(['12', 'not a number']), /Invalid statistic for total/);
  const script = await readFile(scriptUrl, 'utf8');
  assert.match(script, /includeTotal \? statisticsTotal\(values\) : '—'/);
  const html = await readFile(htmlUrl, 'utf8');
  assert.match(html, /id="ultramix-statistics"[\s\S]*?<thead><tr><th scope="col">Criteria<\/th>\s*<th scope="col">Total<\/th>/);
});

test('missing previous-year statistics use badge counts as minimums', async () => {
  const { earlierTrackCount, statisticsTotal } = await helpers();
  const doc = { querySelectorAll: () => [] };
  const tracks = [true, false, true].map(hasBadge => ({
    querySelector: selector => selector === '.year-badge' && hasBadge ? {} : null,
  }));
  const sections = [{ querySelectorAll: selector => selector === '.tracktitle' ? tracks : [] }];
  assert.equal(earlierTrackCount(doc, sections), '2+');
  assert.equal(earlierTrackCount(doc, []), '0+');
  assert.equal(statisticsTotal(['2+', '0+', '3']), '5+');
  const item = {
    textContent: '7 tracks originally released before this year',
    querySelector: () => ({ textContent: '7' }),
  };
  assert.equal(earlierTrackCount({ querySelectorAll: () => [item] }, sections), '7');
});

test('artist totals sum the displayed counts across all mixes', async () => {
  const { artistRowsFor, years } = await helpers();
  const mixes = Array.from(years, (_, index) => ({
    artists: new Map([
      ['Artist A', index === 0 ? 12 : index === 19 ? 3 : 0],
      ...(index === 5 ? [['Artist B', 2]] : []),
    ]),
  }));
  const rows = artistRowsFor(mixes).map(row => Array.from(row));
  assert.deepEqual(rows[0], ['Artist A', 15, 12, ...Array(18).fill(0), 3]);
  assert.equal(rows[1][0], 'Artist B');
  assert.equal(rows[1][1], 2);
  for (const row of rows) {
    assert.equal(row.length, 22);
    assert.equal(row[1], row.slice(2).reduce((sum, count) => sum + count, 0));
  }
  const html = await readFile(htmlUrl, 'utf8');
  assert.match(html, /id="ultramix-artists"[\s\S]*?<thead><tr><th scope="col">Artists<\/th><th scope="col">Total<\/th>/);
});

test('shared artist cards are present in the HTML without JavaScript', async () => {
  const html = await readFile(htmlUrl, 'utf8');
  const list = html.match(/<ul class="ultramix-shared-artists[^"]*" aria-labelledby="ultramix-shared-artists-90-09-heading">([\s\S]*?)<\/ul>/)?.[1];
  assert.ok(list);
  assert.match(list, /<li><img\b[^>]*>[^<]+<\/li>/);
  const css = await readFile(new URL('../public/ultramix/css/index-navigation.css', import.meta.url), 'utf8');
  assert.match(css, /\.ultramix-shared-artists img\s*\{[^}]*width:\s*100%;[^}]*aspect-ratio:\s*1;[^}]*object-fit:\s*cover;/);
});

test('zero-valued cells receive text-muted in both tables without muting other values', async () => {
  const options = [];
  const table = { querySelector: () => ({ append() {} }) };
  const document = { querySelector: () => table, createElement: () => ({ append() {}, style: { setProperty() {} }, classList: { add() {} } }) };
  const $ = () => ({ DataTable: settings => options.push(settings) });
  const { initialiseTable } = await helpers({ document, $ });
  initialiseTable('#ultramix-statistics', [], {}, {});
  initialiseTable('#ultramix-artists', [], {}, {}, { hasTotal: true });
  for (const settings of options) {
    assert.equal(settings.columns[0].createdCell, undefined);
    for (const column of settings.columns.slice(1)) {
      for (const [value, expected] of [[0, true], ['0', true], [1, false], ['10', false], ['—', false], ['0+', false]]) {
        let muted;
        const cell = { classList: { toggle: (name, enabled) => { assert.equal(name, 'text-muted'); muted = enabled; } } };
        column.createdCell(cell, value);
        assert.equal(muted, expected, `value ${value}`);
      }
    }
  }
});

test('numeric sorting handles ordinary figures, qualified figures, ranges and missing values', async () => {
  const { numericSortValue } = await helpers();
  assert.equal(numericSortValue(12), 12);
  assert.equal(numericSortValue('94+'), 94);
  assert.equal(numericSortValue('2011–12'), 2011);
  assert.equal(numericSortValue('—'), -Infinity);
  assert.deepEqual(['94+', '9', '—', '2011–12', '100'].sort((a, b) =>
    numericSortValue(a) - numericSortValue(b)), ['—', '9', '94+', '100', '2011–12']);
});

test('bundled table sources match all current mix pages', () => {
  execFileSync(process.execPath, [new URL('./generate-ultramix-table-sources.mjs', import.meta.url).pathname, '--check']);
});

test('year headings receive the corresponding selected menu text colours', async () => {
  const bundle = await readFile(new URL('../public/ultramix/js/index-table-sources.js', import.meta.url), 'utf8');
  const context = { window: {} };
  runInNewContext(bundle, context);
  const colours = context.window.ultramixYearColours;
  const backgrounds = context.window.ultramixYearBackgrounds;
  assert.equal(Object.keys(colours).length, 20);
  assert.equal(colours['90'].toLowerCase(), '#e6e7e8');
  assert.equal(colours['93'].toLowerCase(), '#7bb666');
  assert.equal(colours['99'].toLowerCase(), '#344c55');
  assert.equal(colours['09'].toLowerCase(), '#9b2583');
  assert.equal(colours['03'].toLowerCase(), '#f68b4b');
  assert.equal(colours['92'].toLowerCase(), '#f90');
  assert.equal(Object.keys(backgrounds).length, 20);
  assert.equal(backgrounds['90'].toLowerCase(), '#fcaf17');
  assert.equal(backgrounds['92'].toLowerCase(), '#f39');
  assert.equal(backgrounds['03'].toLowerCase(), '#673090');
  const headers = [];
  const table = { querySelector: () => ({ append: header => headers.push(header) }) };
  const document = { querySelector: () => table, createElement: () => {
    const header = { append: child => { header.child = child; }, style: { setProperty: (name, value) => { header[name] = value; } },
      classList: { add: name => { header.className = name; } } };
    return header;
  } };
  const $ = () => ({ DataTable() {} });
  const { initialiseTable } = await helpers({ document, $ });
  initialiseTable('#ultramix-statistics', [], colours, backgrounds);
  assert.equal(headers.length, 20);
  for (const header of headers) {
    assert.equal(header.className, 'ultramix-year-heading');
    assert.equal(header.child.className, 'ultramix-year-label');
    assert.equal(header['--ultramix-year-colour'], colours[header.child.textContent]);
    assert.equal(header['--ultramix-year-background'], backgrounds[header.child.textContent]);
  }
});

test('columns run from 09 to 90 and release data follows the mix pages', async () => {
  const { years, releases } = await helpers();
  assert.deepEqual(Array.from(years), [
    '09', '08', '07', '06', '05', '04', '03', '02', '01', '00',
    '99', '98', '97', '96', '95', '94', '93', '92', '91', '90',
  ]);
  assert.deepEqual(Array.from(releases['92']), ['2006', '2010']);
  assert.deepEqual(Array.from(releases['05']), ['2005', '2011']);
});

test('completion status lists the specified mixes and appears first without a total', async () => {
  const { years, completeYears } = await helpers();
  assert.deepEqual(Array.from(years, year => completeYears.has(year) ? 'Yes' : 'No'), [
    'Yes', 'Yes', 'No', 'Yes', 'No', 'No', 'No', 'No', 'No', 'Yes',
    'No', 'No', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes',
  ]);
  const script = await readFile(scriptUrl, 'utf8');
  assert.match(script, /const criteria = \[\s*\['Complete', mix => completeYears\.has\(mix\.year\) \? 'Yes' : 'No'\],/);
});

test('credit parsing includes featured artists and named remixers without splitting group names', async () => {
  const { trackArtists } = await helpers();
  const artists = (title, credit) => Array.from(trackArtists(title, credit));
  assert.deepEqual(artists('Nothing To Worry About - Zongamin Instrumental mix', 'Peter, Bjorn & John'),
    ['Peter, Bjorn & John', 'Zongamin']);
  assert.deepEqual(artists('Yeah!', 'Usher (ft. Lil Jon & Ludacris)'), ['Lil Jon', 'Ludacris', 'Usher']);
  assert.deepEqual(artists('Heartbeats (Rex The Dog Remix)', 'The Knife'), ['The Knife', 'Rex The Dog']);
  assert.deepEqual(artists('Fit But You Know It - The Futureheads Remix / MCs Remix (ft. Kano, Donae\'O & Lady Sovereign)', 'The Streets'),
    ['The Streets', 'Kano', "Donae'O", 'Lady Sovereign', 'The Futureheads']);
  assert.deepEqual(artists('One More Time - Original mix / Acapella', 'Daft Punk'), ['Daft Punk']);
  assert.deepEqual(artists('Song', 'MC Tunes vs 808 State'), ['MC Tunes', '808 State']);
  assert.deepEqual(artists('Total Confusion', 'A Homeboy, A Hippie & A Funki Dred'),
    ['A Homeboy, A Hippie and A Funki Dred']);
  assert.deepEqual(artists('Total Confusion', 'A Homeboy, A Hippie and A Funki Dred'),
    ['A Homeboy, A Hippie and A Funki Dred']);
  assert.deepEqual(artists('Total Confusion (Example Remix)', 'A Homeboy, A Hippie & A Funki Dred'),
    ['A Homeboy, A Hippie and A Funki Dred', 'Example']);
  assert.deepEqual(artists("Living In Darkness - '93 Remix", 'Top Buzz'), ['Top Buzz']);
  assert.deepEqual(artists('Packet Of Peace – Chemical Brothers Remix (aka Dust Brothers Remix)', 'Lionrock'),
    ['Lionrock', 'The Chemical Brothers']);
  assert.deepEqual(artists('Packet Of Peace - Chemical Brothers Remix (aka Dust Brothers Remix)', 'Lionrock'),
    ['Lionrock', 'The Chemical Brothers']);
  assert.deepEqual(artists('Song - Chemical Brothers Remix', 'The Chemical Brothers'), ['The Chemical Brothers']);
  assert.deepEqual(artists('Song', 'Beyonce (ft. Vybz Cartel)'), ['Vybz Kartel', 'Beyoncé']);
  assert.deepEqual(artists('Song', 'Captain Hollywood'), ['Captain Hollywood Project']);
  assert.deepEqual(artists('Song', '!!!'), ['!!! (Chk Chk Chk)']);
  assert.deepEqual(artists('Song', '!!! (Chk Chk Chk)'), ['!!! (Chk Chk Chk)']);
  assert.deepEqual(artists('GBG Belongs To Us', 'Air France with Roos'), ['Roos']);
  assert.deepEqual(artists('Skeleton Boy - Air France Remix', 'Friendly Fires'), ['Friendly Fires', 'Air France']);
  assert.deepEqual(artists('Song', 'Cansei De Ser Sexy (aka CSS)'), ['Cansei De Ser Sexy (aka CSS)']);
  assert.deepEqual(artists('Song', 'Pin Up Girls AKA True Faith & Final Cut'),
    ['Pin Up Girls AKA True Faith', 'Final Cut']);
  assert.deepEqual(artists('Song', 'Hardrive (aka Masters At Work) (ft. Barbara Tucker)'),
    ['Barbara Tucker', 'Hardrive (aka Masters At Work)']);
  assert.deepEqual(artists('Intro', 'Various artists'), []);
});

test('artist reconciliation merges aliases and only splits collaborations with individual rows', async () => {
  const { trackArtists, resolveMixArtists } = await helpers();
  const track = credit => Array.from(trackArtists('Song', credit));
  const mixes = [
    { year: '09', artistCredits: [
      track('Beyonce'), track('Beyoncé'), track('Vybz Cartel'), track('Captain Hollywood'), track('!!!'),
      track('Cansei De Ser Sexy'), track('Cansei De Ser Sexy aka CSS'),
      track('Alan Braxe'), track('Fred Falke'), track('Alan Braxe & Fred Falke'),
      track('Britney Spears'), track('Madonna'), track('Britney Spears & Madonna'),
      track('A Homeboy, A Hippie & A Funki Dred'), track('Underworld'),
      track('Lemon Interupt (aka Underworld)'),
      ['Alan Braxe', 'Alan Braxe & Fred Falke']
    ] },
    { year: '08', artistCredits: [track('Cansei De Ser Sexy (aka CSS)'), track('Captain Hollywood Project'), track('!!! (Chk Chk Chk)')] }
  ];
  resolveMixArtists(mixes);
  const first = mixes[0].artists;
  assert.equal(first.get('Beyoncé'), 2);
  assert.equal(first.get('Vybz Kartel'), 1);
  assert.equal(first.get('Captain Hollywood Project'), 1);
  assert.equal(first.get('!!! (Chk Chk Chk)'), 1);
  assert.equal(mixes[1].artists.get('!!! (Chk Chk Chk)'), 1);
  assert.equal(first.get('Cansei De Ser Sexy (aka CSS)'), 2);
  assert.equal(mixes[1].artists.get('Cansei De Ser Sexy (aka CSS)'), 1);
  assert.equal(first.get('Alan Braxe'), 3);
  assert.equal(first.get('Fred Falke'), 3);
  assert.equal(first.get('Britney Spears'), 2);
  assert.equal(first.get('Madonna'), 2);
  assert.equal(first.has('Alan Braxe & Fred Falke'), false);
  assert.equal(first.has('Britney Spears & Madonna'), false);
  assert.equal(first.get('A Homeboy, A Hippie & A Funki Dred'), 1);
  assert.equal(first.get('Underworld'), 1);
  assert.equal(first.get('Lemon Interupt (aka Underworld)'), 1);
});
