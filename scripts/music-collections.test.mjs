import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Music collections has three pictorial links immediately before Favourites', async () => {
  const html = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const section = html.match(/<section\b[^>]*id="music-collections"[^>]*>([\s\S]*?)<\/section>\s*<section\b[^>]*id="favourites"/)?.[1];
  assert.ok(section);
  const cards = [...section.matchAll(/<div class="col-12 col-sm-6 col-md-4">\s*<a href="([^"]+)" class="card box-pictorial">([\s\S]*?)<\/a>\s*<\/div>/g)];
  assert.equal(cards.length, 3);
  const expected = [
    ['/music/tracks/', 'Cross off the<br>Tracks'],
    ['/music/ukcharthits/', 'UK Chart Hits<br>1952-2019'],
    ['/ultramix', 'Ghost Food presents<br>Ultramix']
  ];
  cards.forEach(([, href, content], index) => {
    assert.equal(href, expected[index][0]);
    assert.match(content, /class="box-pictorial-bg bg-music-0000"/);
    assert.match(content, /class="card-img-overlay content-caption start-0 top-0 p-2"/);
    assert.ok(content.includes(`<div class="subject-title">${expected[index][1]}</div>`));
  });
  const css = await readFile(new URL('../public/css/ghostfood-music-2018.css', import.meta.url), 'utf8');
  assert.match(css, /#music-collections\s+\.box-pictorial-bg\.bg-music-0000::before\s*\{\s*content:\s*none\s*;/);
});
