import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import vm from 'node:vm';

test('Favourites index uses the Music homepage decade cards without the old DataTable', async () => {
  const index = await readFile(new URL('../public/music/faves/index.html', import.meta.url), 'utf8');
  const home = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const section = html => html.match(/<section class="align-center" id="favourites">[\s\S]*?<\/section>/)?.[0];
  assert.ok(section(home));
  assert.ok(section(index));
  const cards = html => [...section(html).matchAll(/<a href="\/music\/faves\/[^"]+" class="card box-pictorial[^"]*">[\s\S]*?<\/a>/g)].map(match => match[0]);
  assert.equal(cards(index).length, 6);
  assert.deepEqual(cards(index), cards(home));
  assert.match(cards(home)[0], /href="\/music\/faves\/20s\/" class="card box-pictorial box-pictorial-unfiltered"/);
  assert.doesNotMatch(index, /faves7019|music-faves\.txt|DataTable|dataTables|btn-show-all-children|btn-hide-all-children|details-control|row-media|medialinks/);
  assert.match(index, /href="\.\.\/\.\.\/css\/grid-auto\.css"/);
  assert.match(index, /href="https:\/\/cdn\.jsdelivr\.net\/npm\/bootstrap@5\.3\.5\/dist\/css\/bootstrap\.min\.css"/);
  assert.match(index, /<h1 class="music-page-title">Favourites(?:<br\/>1970-2029)?<\/h1>/);
});

test('Favourites index selects only from its editable local background list', async () => {
  const index = await readFile(new URL('../public/music/faves/index.html', import.meta.url), 'utf8');
  const script = index.match(/<script>\s*(const images = \[[\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  const images = [...script.matchAll(/'(face-[^']+\.jpg)'/g)].map(match => match[1]);
  assert.ok(images.length > 0);
  assert.equal(new Set(images).size, images.length);
  for (const [i, image] of images.entries()) {
    await access(new URL(`../public/img/music/faces/${image}`, import.meta.url));
    const background = { style: { setProperty(name, value) { this[name] = value; } } };
    const document = { baseURI: 'https://example.test/music/faves/', getElementById: id => {
      assert.equal(id, 'background9099');
      return background;
    } };
    vm.runInNewContext(script, {
      document, URL,
      Math: { floor: Math.floor, random: () => (i + 0.5) / images.length }
    });
    assert.equal(background.style['--music-background-image'], `url("https://example.test/img/music/faces/${image}")`);
  }
});
