import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

test('decade backgrounds use a pseudo-element while retaining both overlays', async () => {
  const css = await readFile(new URL('../public/css/ghostfood-music-2018.css', import.meta.url), 'utf8');
  assert.match(css, /body\.music:where\([^)]*#background2029[^)]*\.banner-music-1519[^)]*\):before\s*\{[^}]*background-image:\s*var\(--music-background-image,\s*none\)/);
  assert.match(css, /body\.music:where\([^)]*\):after\s*\{[^}]*linear-gradient\(135deg[^}]*linear-gradient\(to bottom/);
  for (const range of ['8084', '9099', '9599', '0004', '0009', '0509', '1014', '1519']) {
    assert.match(css, new RegExp(`body\\.banner-music-${range}:before\\s*\\{[^}]*background-image:`));
  }
  assert.match(css, /body\.banner-music-7079:before,\s*\.bg-favourites-ukcharthits-seventies\s*\{[^}]*face-bowie75\.jpg/);
});

test('2020s background selects a card image and leaves the property unset without one', async () => {
  const html = await readFile(new URL('../public/music/faves/20s/index.html', import.meta.url), 'utf8');
  const script = html.match(/var images = \$\('\.box-pictorial-bg'\)\.map\([\s\S]*?(?=<\/script>)/)?.[0];
  assert.ok(script);
  for (const backgrounds of [
    ['url("https://example.test/first.jpg")', 'none', "url('https://example.test/second.jpg')"],
    ['none']
  ]) {
    let property;
    const $ = selector => {
      if (selector === '.box-pictorial-bg') {
        return { map(callback) {
          const matches = backgrounds.map(value => callback.call({ style: { backgroundImage: value } })).filter(Boolean);
          return { get: () => matches };
        } };
      }
      assert.equal(selector, '#background2029');
      return { css(name, value) { property = [name, value]; } };
    };
    runInNewContext(script, { $, Math: { floor: Math.floor, random: () => .75 } });
    assert.deepEqual(property, backgrounds.length > 1
      ? ['--music-background-image', 'url("https://example.test/second.jpg")']
      : undefined);
  }
});

test('random decade backgrounds set an absolute image URL on the shared property', async () => {
  const pages = [
    ['artists', '0009', '../../img/music/faces/'],
    ['faves/70s', '7079', '../../../img/music/faces/'],
    ['faves/80s', '8089', '../../../img/music/faces/'],
    ['faves/90s', '9099', '../../../img/music/faces/'],
    ['faves/00s', '0009', '../../../img/music/faces/']
  ];
  for (const [path, id, prefix] of pages) {
    const html = await readFile(new URL(`../public/music/${path}/index.html`, import.meta.url), 'utf8');
    const script = html.match(/var images = \[[^\]]+\];\s*\$\('#background\d+'\)\.css\([^;]+;/)?.[0];
    assert.ok(script, `${path}: random background script`);
    const images = [...script.matchAll(/'(face-[^']+\.jpg)'/g)].map(([, image]) => image);
    assert.ok(images.length, `${path}: image choices`);
    for (const baseURI of [`https://example.test/music/${path}/`, `file:///site/music/${path}/`]) {
      for (const [index, image] of images.entries()) {
        let property;
        const $ = selector => {
          assert.equal(selector, `#background${id}`);
          return { css(name, value) { property = [name, value]; } };
        };
        runInNewContext(script, {
          $, URL, document: { baseURI },
          Math: { floor: Math.floor, random: () => (index + .5) / images.length }
        });
        assert.deepEqual(property, ['--music-background-image', `url("${new URL(prefix + image, baseURI).href}")`]);
      }
    }
  }
});
