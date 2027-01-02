import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

test('Artists DataTable uses the HTML headings and retains its column mappings', async () => {
  const html = await readFile(new URL('../public/music/artists/index.html', import.meta.url), 'utf8');
  const table = html.match(/<table id="artists-index"[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const headingRow = table.match(/<thead>[\s\S]*?<tr>([\s\S]*?)<\/tr>/)?.[1];
  assert.ok(headingRow);
  const headings = [...headingRow.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)]
    .map(([, heading]) => heading.replace(/<[^>]*>/g, '').trim());
  const script = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  let settings;
  const jquery = selector => selector === '#background0009'
    ? { css() {} }
    : { DataTable(options) { settings = options; } };
  jquery.fn = { DataTable: { isDataTable: () => false } };
  runInNewContext(script, { $: jquery, console, URL, document: { baseURI: 'https://example.test/music/artists/' } });
  assert.ok(settings);
  assert.equal(settings.autoWidth, false);
  assert.equal(settings.columns.length, headings.length);
  assert.deepEqual(Array.from(settings.columns, column => column.data), [
    'artist', 'image', 'score', 'track1', 'track2', 'track3',
    'releasingSince', 'origins', 'associations', 'notes'
  ]);
  assert.ok(Array.from(settings.columns).every(column => !Object.hasOwn(column, 'title')));
  assert.deepEqual(headings.slice(3, 6), [
    '2020s (or unsorted) Top Tracks', '2010s Top Tracks', '2000s Top Tracks'
  ]);
  assert.equal(settings.order[0][0], 2);
  assert.equal(settings.order[0][1], 'desc');
});

test('requested Artists table headings are left aligned', async () => {
  const html = await readFile(new URL('../public/music/artists/index.html', import.meta.url), 'utf8');
  const table = html.match(/<table id="artists-index"[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const headings = [...table.matchAll(/<th\b([^>]*)>([\s\S]*?)<\/th>/g)]
    .map(([, attributes, content]) => ({
      attributes,
      title: content.replace(/<[^>]*>/g, '').trim()
    }));
  for (const title of [
    'Artist', '2020s (or unsorted) Top Tracks', '2010s Top Tracks',
    '2000s Top Tracks', 'Origins', 'Associations'
  ]) {
    const heading = headings.find(item => item.title === title);
    assert.ok(heading, `${title} heading exists`);
    assert.match(heading.attributes, /class="[^"]*\btext-start\b/);
  }
});

test('Artists table keeps its declared column widths when horizontally scrolling', async () => {
  const html = await readFile(new URL('../public/music/artists/index.html', import.meta.url), 'utf8');
  const style = html.match(/#artists-index\s*\{([^}]*)\}/)?.[1];
  assert.ok(style);
  assert.match(style, /table-layout:\s*fixed/);
  assert.match(style, /width:\s*max-content\s*!important/);
  assert.match(style, /min-width:\s*0/);
  assert.match(style, /max-width:\s*none/);
  assert.match(html, /#artists-index th\s*\{\s*box-sizing:\s*border-box/);
  const table = html.match(/<table id="artists-index"[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const headings = [...table.matchAll(/<th\b([^>]*)>/g)];
  assert.equal(headings.length, 10);
  for (const [, attributes] of headings) assert.match(attributes, /style="[^"]*\bwidth:\s*\d+px/);
});
