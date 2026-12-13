import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const music = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
const tracks = await readFile(new URL('../public/music/tracks/index.html', import.meta.url), 'utf8');
const playlists = await readFile(new URL('../public/music/playlists/index.html', import.meta.url), 'utf8');

test('playlist tables and navigation are on the tracks page', () => {
  assert.doesNotMatch(music, /id="playlists-index"|href="#playindex"/);
  assert.match(music, /href="\/music\/tracks\/">Tracks<\/a>/);
  assert.match(tracks, /href="#playlist-details" class="active"[^>]*>Playlist details<\/a>/);
  assert.match(tracks, /href="#tracks-playlisted"[^>]*>Tracks playlisted<\/a>/);
  assert.match(tracks, /id="playlist-details"[\s\S]*id="playlists-index"[\s\S]*id="tracks-playlisted"[\s\S]*id="playlist-tracks"/);
  const detailsTable = tracks.match(/<table id="playlists-index"[\s\S]*?<\/table>/)?.[0];
  assert.ok(detailsTable);
  assert.ok((detailsTable.match(/<tr(?:\s|>)/g) || []).length > 120);
  assert.match(tracks, /favourites-tabs\.js/);
  assert.match(tracks, /shown\.bs\.tab/);
});

test('all three track tables show pagination above and below the table', () => {
  for (const id of ['playlists-index', 'playlist-tracks', 'weekly-tracks']) {
    const config = tracks.match(new RegExp(`\\$\\('#${id}'\\)\\.DataTable\\(\\{\\s*dom:\\s*'([^']+)'`));
    assert.ok(config, `DataTable configuration for ${id}`);
    const dom = config[1].replace(/"[^"]*"/g, '');
    const [above, below] = dom.split('t');
    assert.ok(above.includes('p'), `${id} has pagination above`);
    assert.ok(below?.includes('p'), `${id} has pagination below`);
  }
});

test('former playlists page redirects to tracks with a fallback link', () => {
  assert.match(playlists, /<meta http-equiv="refresh" content="6; url='\/music\/tracks\/'"/);
  assert.match(playlists, /href="\/music\/tracks\/">Tracks<\/a>/);
});
