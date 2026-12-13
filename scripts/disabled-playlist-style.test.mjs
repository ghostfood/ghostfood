import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('all disabled playlist links use the shared Big Dig style', async () => {
  const css = await readFile(new URL('../public/css/ghostfood-music.css', import.meta.url), 'utf8');
  assert.match(css, /\.btn\.disabled\[aria-disabled="true"\]\[aria-label\$="playlist link not yet available"\]\s*\{\s*background-color:\s*transparent;\s*border-color:\s*rgba\(255,255,255,\.9\);\s*color:\s*rgba\(255,255,255,\.9\);\s*opacity:\s*\.65;\s*\}/);
  for (const path of ['tracks', ...['70s', '80s', '90s', '00s', '10s', '20s'].map(decade => `faves/${decade}`)]) {
    const html = await readFile(new URL(`../public/music/${path}/index.html`, import.meta.url), 'utf8');
    assert.match(html, /href="(?:\.\.\/)+css\/ghostfood-music\.css"/, `${path} loads shared stylesheet`);
    const links = [...html.matchAll(/<a\b[^>]*aria-label="[^"]*playlist link not yet available"[^>]*>/g)];
    assert.ok(links.length, `${path} has unavailable playlist links`);
    for (const [link] of links) {
      assert.match(link, /class="[^"]*\bbtn\b[^"]*\bdisabled\b/);
      assert.match(link, /aria-disabled="true"/);
    }
  }
});
