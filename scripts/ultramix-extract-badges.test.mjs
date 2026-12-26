import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('extract badges replace track markers on every mix', async () => {
  const years = [...Array.from({ length: 10 }, (_, i) => 90 + i), ...Array.from({ length: 10 }, (_, i) => `0${i}`)];
  let trackCount = 0;
  for (const year of years) {
    const html = await readFile(new URL(`../public/ultramix/${year}.html`, import.meta.url), 'utf8');
    assert.doesNotMatch(html, /\bextractonly\b/, `${year}: old extract marker remains`);
    assert.doesNotMatch(html, /<span class="extract">x<\/span>/, `${year}: old extract span remains`);
    const badges = [...html.matchAll(/<span class="extract-badge">Extract<\/span>/g)];
    const titleBadges = [...html.matchAll(/<span class="tracktitle">(?:(?!<\/span>)[\s\S])*<span class="extract-badge">Extract<\/span>/g)];
    assert.equal(badges.length, titleBadges.length, `${year}: badge placement`);
    trackCount += titleBadges.length;
  }
  assert.equal(trackCount, 126);
  const css = await readFile(new URL('../public/ultramix/css/ultramix.css', import.meta.url), 'utf8');
  assert.match(css, /\.debut-badge,\s*\.extract-badge,\s*\.year-badge\s*\{/);
});
