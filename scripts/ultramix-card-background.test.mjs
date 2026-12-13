import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

test('Ultramix card randomly selects among all twenty available backgrounds', async () => {
  const html = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../public/css/ghostfood-music-2018.css', import.meta.url), 'utf8');
  const script = await readFile(new URL('../public/js/ultramix-card-background.js', import.meta.url), 'utf8');
  assert.match(html, /<a href="\/ultramix"[^>]*>\s*<div id="ultramix-card-background" class="box-pictorial-bg bg-music-0000 bg-avatar-ultramix-00">/);
  assert.match(html, /<script src="\.\.\/js\/ultramix-card-background\.js"><\/script>/);

  for (let index = 0; index < 20; index++) {
    const year = String((90 + index) % 100).padStart(2, '0');
    await access(new URL(`../public/img/music/avatar-ultramix-${year}.png`, import.meta.url));
    assert.ok(css.includes(`.bg-avatar-ultramix-${year} {\n  background-image: url(../img/music/avatar-ultramix-${year}.png) !important;`));
    let replaced = false;
    const classList = {
      replace: (original, selected) => {
        assert.equal(original, 'bg-avatar-ultramix-00');
        assert.equal(selected, `bg-avatar-ultramix-${year}`);
        replaced = true;
      }
    };
    const document = {
      getElementById: id => {
        assert.equal(id, 'ultramix-card-background');
        return { classList };
      }
    };
    runInNewContext(script, { document, Math: { floor: Math.floor, random: () => (index + 0.5) / 20 }, String });
    assert.ok(replaced);
  }
});
