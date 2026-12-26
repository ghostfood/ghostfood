import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('shaded mix content does not extend beyond its container', async () => {
  const css = await readFile(new URL('../public/ultramix/css/ultramix.css', import.meta.url), 'utf8');
  const rule = css.match(/\.shaded\s*\{([^}]*)\}/)?.[1];
  assert.ok(rule);
  assert.doesNotMatch(rule, /margin(?:-inline|-left|-right)?:[^;]*-\s*\d/);
  assert.doesNotMatch(css, /overflow-x\s*:\s*(?:hidden|clip)/);
});
