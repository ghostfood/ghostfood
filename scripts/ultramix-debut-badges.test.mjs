import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('debut badges replace debut icons and remain beside artists', async () => {
  const years = [...Array.from({ length: 10 }, (_, i) => 90 + i), ...Array.from({ length: 10 }, (_, i) => `0${i}`)];
  let count = 0;
  for (const year of years) {
    const html = await readFile(new URL(`../public/ultramix/${year}.html`, import.meta.url), 'utf8');
    assert.doesNotMatch(html, /\bicons-d(?:pr|p|r)?\b/, `${year}: old debut icon remains`);
    assert.doesNotMatch(html, /<span\b[^>]*class="[^"]*\bicons\b/, `${year}: icon span remains`);
    assert.doesNotMatch(html, /\bid="tracklist-key"/, `${year}: tracklist key remains`);
    const entries = [...html.matchAll(/<li\b[^>]*>[\s\S]*?<\/li\s*>/gi)].map(([entry]) => entry);
    for (const entry of entries) {
      const badges = [...entry.matchAll(/<div class="debut-badge">Debut<\/div>/g)];
      assert.ok(badges.length <= 1, `${year}: ${entry}`);
      if (badges.length) {
        assert.match(entry, /<\/span>\s*[^<\s][^<]*\s+<div class="debut-badge">Debut<\/div>\s*(?:<br\s*\/?>\s*)?<\/li\s*>/i);
        count++;
      }
    }
  }
  assert.equal(count, 1948);
});
