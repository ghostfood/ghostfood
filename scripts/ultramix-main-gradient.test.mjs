import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mix page main sections have top and bottom gradients behind their content', async () => {
  const css = await readFile(new URL('../public/ultramix/css/ultramix.css', import.meta.url), 'utf8');
  assert.match(css, /\.main\s*\{[^}]*position:\s*relative;[^}]*isolation:\s*isolate;/);
  const rule = css.match(/\.main::before,\s*\.main::after\s*\{([^}]*)\}/)?.[1];
  assert.ok(rule);
  for (const declaration of [
    /content:\s*'';/,
    /position:\s*absolute;/,
    /left:\s*0;/,
    /width:\s*100%;/,
    /height:\s*300px;/,
    /z-index:\s*-1;/,
    /pointer-events:\s*none;/,
  ]) {
    assert.match(rule, declaration);
  }
  assert.match(css, /\.main::before\s*\{\s*top:\s*0;\s*background:\s*linear-gradient\(to bottom,\s*rgba\(0,\s*0,\s*0,\s*\.5\),\s*transparent\);\s*\}/);
  assert.match(css, /\.main::after\s*\{\s*bottom:\s*0;\s*background:\s*linear-gradient\(to bottom,\s*transparent,\s*rgba\(0,\s*0,\s*0,\s*\.5\)\);\s*\}/);
});
