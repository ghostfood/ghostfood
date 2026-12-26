import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Ultramix 08 active chapter links use the page active colours', async () => {
  const html = await readFile(new URL('../public/ultramix/08.html', import.meta.url), 'utf8');
  assert.match(html, /<ul class="nav nav-pills" role="tablist">/);
  assert.match(html, /<a class="nav-link active" data-bs-toggle="pill" href="#tab01">/);
  assert.match(html, /\.nav-pills \.nav-link\.active,\s*\.nav-pills \.show > \.nav-link\s*\{\s*background-color:\s*#039;\s*color:\s*#cf0;/);
});
