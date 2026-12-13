import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Earcatchers playlist buttons match the category buttons', async () => {
  for (const [decade, start, end] of [
    ['00s', 'id="earcatchers0009"', 'id="atoz"'],
    ['10s', 'id="earcatchers1519"', 'id="abigdig"'],
  ]) {
    const html = await readFile(new URL(`../public/music/faves/${decade}/index.html`, import.meta.url), 'utf8');
    const first = html.indexOf(start);
    const last = html.indexOf(end, first);
    assert.ok(first !== -1 && last > first, `${decade} Earcatchers tabs exist`);
    const buttons = [...html.slice(first, last).matchAll(/<a href="(https:\/\/open\.spotify\.com\/[^"]+)"\s+class="([^"]+)" aria-label="Open in Spotify">([^<]+)<\/a>/g)];
    assert.equal(buttons.length, 10);
    for (const [, , classes, text] of buttons) {
      assert.equal(classes, 'btn width-100 mvm align-center d-block');
      assert.equal(text.trim(), 'Open in Spotify');
    }
  }
});
