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

test('all Ultramix footers have the home link, icon and working back-to-top control', async () => {
  const years = Array.from({ length: 20 }, (_, i) => String((1990 + i) % 100).padStart(2, '0'));
  for (const page of [...years, 'index']) {
    const html = await readFile(new URL(`../public/ultramix/${page}.html`, import.meta.url), 'utf8');
    const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0];
    assert.ok(footer, `${page}: missing footer`);
    assert.match(footer, /<footer class="d-flex flex-column align-items-center justify-content-center text-center">/);
    assert.match(footer, /<a href="https:\/\/ghostfood\.uk" aria-label="Ghost Food home"><span class="ghostfood-icon swing w-auto mb-2"><img src="\.\.\/img\/icon-ghostfood\.png" alt="" height="24" width="24"><\/span><\/a>/);
    assert.match(footer, /<span>© <a href="https:\/\/ghostfood\.uk">Ghost Food<\/a> Productions<\/span>/);
    assert.match(footer, /id="top"[^>]*class="pos-rel shade-50 disc-sm nav-arrow top"/);
    assert.equal((html.match(/src="\.\.\/js\/functions-general\.js"/g) || []).length, 1, `${page}: back-to-top script`);
  }
});
