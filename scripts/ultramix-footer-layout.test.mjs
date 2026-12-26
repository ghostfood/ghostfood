import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Ultramix footer follows content and fills short viewports', async () => {
  const css = await readFile(new URL('../public/ultramix/css/ultramix.css', import.meta.url), 'utf8');
  assert.match(css, /body\s*\{[^}]*min-height:\s*100vh;[^}]*display:\s*flex;[^}]*flex-direction:\s*column;/);
  assert.match(css, /footer\s*\{[^}]*margin:\s*auto auto 0;/);
  const shade = css.match(/\.shaded::before\s*\{([^}]*)\}/)?.[1];
  assert.ok(shade);
  assert.match(shade, /top:\s*100px;/);
  assert.match(shade, /bottom:\s*0;/);
  assert.doesNotMatch(shade, /height:\s*100%/);
});
