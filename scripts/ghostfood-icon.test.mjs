import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map((entry) => {
    const name = path.join(directory, entry.name);
    return entry.isDirectory() ? htmlFiles(name) : entry.name.endsWith('.html') ? [name] : [];
  }));
  return files.flat();
}

test('all static skull icons have the shared wrapper and stylesheet', async () => {
  let count = 0;
  for (const file of await htmlFiles(root)) {
    const html = await readFile(file, 'utf8');
    const icons = [...html.matchAll(/<img\b[^>]*\bsrc=["'][^"']*icon-ghostfood(?:-(?:design|music|statjam))?\.png["'][^>]*>/gi)];
    if (!icons.length) continue;
    count += icons.length;
    for (const icon of icons) {
      assert.match(html.slice(Math.max(0, icon.index - 100), icon.index), /<span class="ghostfood-icon(?: [^"]*)?">$/, file);
      assert.match(html.slice(icon.index + icon[0].length), /^<\/span>/, file);
    }
    const stylesheet = html.match(/<link\b[^>]*href=["']([^"']*ghostfood-icon\.css)["'][^>]*>/i);
    assert.ok(stylesheet, `${file} is missing the icon stylesheet`);
    assert.equal(path.resolve(path.dirname(file), stylesheet[1]), path.join(root, 'css/ghostfood-icon.css'));
  }
  assert.ok(count > 0, 'No skull icons found');
});
