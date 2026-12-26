import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('social link lists are removed without removing the main wrapper', async () => {
  const years = [...Array.from({ length: 10 }, (_, i) => 90 + i), ...Array.from({ length: 10 }, (_, i) => `0${i}`)];
  for (const page of [...years.map((year) => `${year}.html`), 'index.html']) {
    const html = await readFile(new URL(`../public/ultramix/${page}`, import.meta.url), 'utf8');
    assert.equal([...html.matchAll(/<div class="main">/g)].length, 1, `${page}: main wrapper`);
    assert.doesNotMatch(html, /<ul class="content">|icon-mixcloud\.png|icon-soundcloud\.png|icon-lastfm\.png/, `${page}: social list`);
    assert.match(html, /<\/div>(?:\s|<!--[\s\S]*?-->)*<footer>/, `${page}: main wrapper closes before the footer`);
  }
});
