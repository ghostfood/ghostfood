import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('earlier-release markers use the preceding calendar year badge', async () => {
  const years = [...Array.from({ length: 10 }, (_, i) => 90 + i), ...Array.from({ length: 10 }, (_, i) => `0${i}`)];
  let count = 0;
  for (const year of years) {
    const previous = (Number(year) >= 90 ? 1900 : 2000) + Number(year) - 1;
    const html = await readFile(new URL(`../public/ultramix/${year}.html`, import.meta.url), 'utf8');
    assert.doesNotMatch(html, /\bicons-p(?:r)?\b/, `${year}: old earlier-release icon remains`);
    const entries = [...html.matchAll(/<li\b[^>]*>[\s\S]*?<\/li\s*>/gi)].map(([entry]) => entry);
    for (const entry of entries) {
      const badges = [...entry.matchAll(/<span class="year-badge">(\d{4})<\/span>/g)];
      assert.ok(badges.length <= 1, `${year}: duplicate year badges`);
      if (!badges.length) continue;
      assert.equal(Number(badges[0][1]), previous, `${year}: badge year`);
      assert.match(entry, /<span class="tracktitle">[\s\S]*<span class="year-badge">\d{4}<\/span>\s*<\/span>/);
      count++;
    }
  }
  assert.equal(count, 329);
});
