import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('debut badges use the heading colour or the brighter page accent', async () => {
  const years = [...Array.from({ length: 10 }, (_, i) => 90 + i), ...Array.from({ length: 10 }, (_, i) => `0${i}`)];
  const accentPages = new Map([
    ['90', '#e6e7e8'],
    ['93', '#7bb666'],
    ['95', '#c00'],
    ['01', '#f287b7'],
    ['05', '#b4cc2d'],
    ['07', '#6cf'],
  ]);
  for (const year of years) {
    const html = await readFile(new URL(`../public/ultramix/${year}.html`, import.meta.url), 'utf8');
    assert.match(
      html,
      /h2,\s*h3,\s*\.debut-badge\s*\{\s*color:\s*#[0-9a-f]{3,8};\s*\}/i,
      `${year}: headings and debut badges have a base colour rule`,
    );
    const accent = accentPages.get(String(year));
    if (accent) {
      const rule = html.match(/^\.debut-badge\s*\{\s*color:\s*(#[0-9a-f]{3,8});\s*\}/im);
      assert.equal(rule?.[1].toLowerCase(), accent, `${year}: badge accent`);
      const hrow = html.match(/[^{}]*\.h-left,\s*\.h-row,\s*\.main,\s*body[^{}]*\{\s*background-color:\s*(#[0-9a-f]{3,8})/i);
      assert.equal(hrow?.[1].toLowerCase(), accent, `${year}: h-row background`);
    } else {
      assert.doesNotMatch(html, /^\.debut-badge\s*\{\s*color:/im, `${year}: no debut badge override`);
    }
    const inlineStyle = html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/i)?.[1];
    assert.ok(inlineStyle);
    assert.doesNotMatch(inlineStyle, /\.(?:extract|year)-badge\b/, `${year}: no page-specific extract or year colours`);
  }
  const css = await readFile(new URL('../public/ultramix/css/ultramix.css', import.meta.url), 'utf8');
  assert.match(css, /\.debut-badge,\s*\.extract-badge,\s*\.year-badge\s*\{[^}]*border:\s*1px solid currentColor;/);
  assert.match(css, /\.extract-badge,\s*\.year-badge\s*\{\s*color:\s*rgba\(255,\s*255,\s*255,\s*\.5\);\s*\}/);
});
