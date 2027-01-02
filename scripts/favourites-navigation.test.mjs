import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { decades, replaceFavouritesNavigation } from './favourites-navigation.mjs';

test('every decade page has navigation to all six decades', async () => {
  for (const { path } of decades) {
    const html = await readFile(new URL(`../public/music/faves/${path}/index.html`, import.meta.url), 'utf8');
    assert.equal(replaceFavouritesNavigation(html, path), html);
    const block = html.match(/<!-- More Favourites: start -->[\s\S]*?<!-- More Favourites: end -->/)?.[0];
    assert.ok(block);
    assert.ok(html.indexOf(block) < html.indexOf('<footer>'));
    assert.match(block, /<nav[^>]*aria-label="Favourites decade by decade"/);
    assert.match(block, /<h3>Favourites decade by decade<\/h3>/);
    assert.match(block, /href="\/music\/faves\/20s\/" class="card box-pictorial box-pictorial-unfiltered">\s*<div class="box-pictorial-bg bg-2020-2029">/);
    for (const other of decades) {
      assert.equal((block.match(new RegExp(`href="/music/faves/${other.path}/"`, 'g')) ?? []).length, 1);
    }
    assert.equal((block.match(/class="card box-pictorial"/g) ?? []).length, 5);
    assert.equal((block.match(/class="card box-pictorial box-pictorial-unfiltered"/g) ?? []).length, 1);
  }
});

test('navigation generation rejects unknown decades and invalid markers', () => {
  assert.throws(() => replaceFavouritesNavigation('', 'other'), /Unknown decade/);
  assert.throws(() => replaceFavouritesNavigation('', '70s'), /Expected exactly one/);
  assert.throws(() => replaceFavouritesNavigation('<!-- More Favourites: start --><!-- More Favourites: end --><!-- More Favourites: start -->', '70s'), /Expected exactly one/);
});
