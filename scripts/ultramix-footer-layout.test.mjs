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

test('index footer centres its stacked content with Bootstrap utilities', async () => {
  const html = await readFile(new URL('../public/ultramix/index.html', import.meta.url), 'utf8');
  assert.match(html, /<footer class="d-flex flex-column align-items-center justify-content-center text-center">[\s\S]*?class="ghostfood-icon swing w-auto"><img src="\.\.\/img\/icon-ghostfood\.png" alt="" height="24" width="24">/);
  assert.match(html, /<div class="d-flex w-100 justify-content-center text-center text-sm text-muted">© Ghost Food Productions<\/div>/);
  assert.match(html, /id="top"[^>]*class="pos-rel shade-50 disc-sm nav-arrow top"/);
  assert.match(html, /src="\.\.\/js\/functions-general\.js"/);
});
