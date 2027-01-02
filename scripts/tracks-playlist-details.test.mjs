import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('playlist type cells do not wrap their contents in a formatting div', async () => {
  const html = await readFile(new URL('../public/music/tracks/index.html', import.meta.url), 'utf8');
  const table = html.match(/<table id="playlists-index"[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const rows = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)];
  let checked = 0;
  for (const [, row] of rows) {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)];
    if (cells.length !== 5) continue;
    assert.doesNotMatch(cells[3][1], /<div class="align-left text-left p-1 fs-6">/);
    checked++;
  }
  assert.ok(checked > 0);
});

test('added playlist details match local track counts and earliest recorded dates', async () => {
  const html = await readFile(new URL('../public/music/tracks/index.html', import.meta.url), 'utf8');
  const { data } = JSON.parse(await readFile(new URL('../public/music/playlists/array-playlist-tracks.json', import.meta.url), 'utf8'));
  const table = html.match(/<table id="playlists-index"[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const decode = value => value.replace(/&(?:amp|lt|gt|quot|#39);/g, entity => ({
    '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'"
  })[entity]);
  const groups = new Map();
  for (const track of data) {
    const name = track[1].trim();
    const key = name.toLowerCase();
    const date = track[10].slice(0, 10);
    const entry = groups.get(key) ?? { name, date, count: 0 };
    entry.date = date < entry.date ? date : entry.date;
    entry.count++;
    groups.set(key, entry);
  }
  const rows = [...table.matchAll(/<tr data-source="tracks-playlisted">\s*<td data-order="([^"]*)"><div class="my-1">([^<]*)<\/div><\/td>\s*<td><div class="align-left text-left p-1(?: [^"]*)?">([^<]*)<\/div>[\s\S]*?<\/td>\s*<td>(\d+)<\/td>\s*<td><\/td>\s*<td><\/td>\s*<\/tr>/g)];
  assert.equal(rows.length, 497);
  assert.equal((table.match(/<tr data-source="tracks-playlisted">/g) ?? []).length, rows.length);
  const seen = new Set();
  for (const [, order, displayedDate, encodedTitle, count] of rows) {
    const title = decode(encodedTitle);
    const key = title.toLowerCase();
    const group = groups.get(key);
    assert.ok(group, `track data contains ${title}`);
    assert.ok(!seen.has(key), `no duplicate for ${title}`);
    seen.add(key);
    const expectedDate = group.date === '1970-01-01' ? '' : group.date;
    assert.equal(title, group.name);
    assert.equal(order, expectedDate, `${title} date sort value`);
    assert.equal(displayedDate, expectedDate, `${title} displayed date`);
    assert.equal(Number(count), group.count, `${title} track count`);
  }
});

test('all playlist buttons appear beneath their titles, with unavailable links disabled', async () => {
  const html = await readFile(new URL('../public/music/tracks/index.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../public/css/mod-data-table.css', import.meta.url), 'utf8');
  assert.match(html, /#playlists-index tbody td:nth-child\(2\) > \.align-left\s*\{\s*width:\s*100%;\s*\}/);
  assert.match(css, /:where\(\.tracks-page\) #playlists-index tbody td:nth-child\(2\) > \.align-left\s*\{\s*display:\s*flex;\s*float:\s*none;\s*\}/);
  assert.match(html, /href="\.\.\/\.\.\/css\/ghostfood-music\.css"/);
  const table = html.match(/<table id="playlists-index"[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const rows = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)]
    .map(row => [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(cell => cell[1]))
    .filter(cells => cells.length);
  assert.equal(rows.length, 621);
  let liveSpotify = 0;
  for (const cells of rows) {
    assert.equal(cells.length, 5);
    assert.doesNotMatch(cells[0], /<a\b/);
    const buttons = [...cells[1].matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)];
    assert.equal(buttons.length, 2);
    assert.match(cells[1], /<div class="align-left text-left p-1(?: [^"]*)?">[\s\S]*?<\/div>\s*<div class="d-flex flex-wrap(?: [^"]*)?"/);
    const [[, spotify, spotifyText], [, apple, appleText]] = buttons;
    assert.match(spotify, /\bicon-spotify\b/);
    assert.equal(spotifyText, 'Open in Spotify');
    assert.match(apple, /\bicon-apple-music\b/);
    assert.equal(appleText, 'Open in Apple Music');
    assert.match(apple, /\bdisabled\b[^>]*aria-disabled="true"[^>]*tabindex="-1"/);
    if (spotify.includes('href="#"')) {
      assert.match(spotify, /\bdisabled\b[^>]*aria-disabled="true"[^>]*tabindex="-1"/);
    } else {
      assert.match(spotify, /href="https:\/\/open\.spotify\.com\//);
      assert.doesNotMatch(spotify, /\bdisabled\b/);
      liveSpotify++;
    }
  }
  assert.equal(liveSpotify, 124);
});
