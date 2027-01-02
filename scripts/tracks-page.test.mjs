import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import vm from 'node:vm';

const music = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
const tracks = await readFile(new URL('../public/music/tracks/index.html', import.meta.url), 'utf8');
const playlists = await readFile(new URL('../public/music/playlists/index.html', import.meta.url), 'utf8');

test('Tracks background is selected from its editable local image list', async () => {
  const script = tracks.match(/<script>\s*(const images = \[[\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  assert.doesNotMatch(tracks, /face-images\.json/);
  const images = [...script.matchAll(/'(face-[^']+\.jpg)'/g)].map(match => match[1]);
  assert.ok(images.length > 0);
  assert.equal(new Set(images).size, images.length);
  for (const [i, image] of images.entries()) {
    await access(new URL(`../public/img/music/faces/${image}`, import.meta.url));
    const background = { style: { setProperty(name, value) { this[name] = value; } } };
    vm.runInNewContext(script, {
      document: { baseURI: 'https://example.test/music/tracks/', getElementById: id => {
        assert.equal(id, 'background0009');
        return background;
      } },
      URL, Math: { floor: Math.floor, random: () => (i + 0.5) / images.length }
    });
    assert.equal(background.style['--music-background-image'], `url("https://example.test/img/music/faces/${image}")`);
  }
});

test('Tracks DataTable styling is shared and page-scoped', async () => {
  const css = await readFile(new URL('../public/css/mod-data-table.css', import.meta.url), 'utf8');
  const inlineStyles = tracks.match(/<style type="text\/css">([\s\S]*?)<\/style>/)?.[1];
  assert.ok(inlineStyles);
  assert.match(tracks, /<body id="background0009" class="music tracks-page">/);
  assert.match(css, /:where\(\.tracks-page\) \.table\.dataTable>thead>tr>th/);
  assert.match(css, /:where\(\.tracks-page\) \.dataTables_wrapper \.dataTables_filter input/);
  assert.match(css, /:where\(\.tracks-page\) #playlist-tracks td:nth-of-type\(12\)/);
  assert.doesNotMatch(inlineStyles, /\.table\.dataTable|\.dataTables_filter input|font-size:\s*9\.5px/);
  assert.match(inlineStyles, /#playlist-tracks td:nth-of-type\(2\)[\s\S]*?text-align:\s*left/);
  assert.match(inlineStyles, /#playlists-index tbody td:nth-child\(2\) > \.align-left\s*\{\s*width:\s*100%/);
});

test('playlist track order, duration, release date and tempo cells are centered', () => {
  const styles = tracks.match(/<style type="text\/css">([\s\S]*?)<\/style>/)?.[1];
  const table = tracks.match(/<table id="playlist-tracks"[\s\S]*?<\/table>/)?.[0];
  assert.ok(styles && table);
  const headings = [...table.matchAll(/<th\b[^>]*>([^<]*)<\/th>/g)].map(([, heading]) => heading.trim());
  for (const heading of ['Order in list', 'Duration', 'Release date', 'Tempo']) {
    const column = headings.indexOf(heading) + 1;
    assert.ok(column, `${heading} column exists`);
    const selector = `#playlist-tracks td:nth-of-type(${column})`;
    const rules = [...styles.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, selectors]) => selectors.split(',').some(value => value.trim() === selector))
      .map(([, , declarations]) => declarations);
    assert.equal(rules.length, 1, `${heading} has one alignment rule`);
    assert.match(rules[0], /text-align:\s*center\s*!important/);
  }
});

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

test('supplied playlist links are enabled and placeholders remain disabled', () => {
  const detailsTable = tracks.match(/<table id="playlists-index"[\s\S]*?<\/table>/)?.[0];
  assert.ok(detailsTable);
  const links = [...detailsTable.matchAll(/<a\b[^>]*class="[^"]*\bicon-(?:apple-music|spotify)\b[^"]*"[^>]*>/g)];
  assert.ok(links.length);
  for (const [link] of links) {
    const href = link.match(/\bhref="([^"]*)"/)?.[1];
    assert.ok(href, `playlist link has an href: ${link}`);
    if (href === '#') {
      assert.match(link, /\bdisabled\b/);
      assert.match(link, /aria-disabled="true"/);
      assert.match(link, /tabindex="-1"/);
      assert.match(link, /playlist link not yet available/);
    } else {
      assert.doesNotMatch(link, /\bdisabled\b|aria-disabled|tabindex="-1"|playlist link not yet available/);
    }
  }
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
