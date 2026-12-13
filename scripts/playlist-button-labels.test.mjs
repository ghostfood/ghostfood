import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const publicRoot = fileURLToPath(new URL('../public/', import.meta.url));

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const results = await Promise.all(entries.map(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.isFile() && entry.name.endsWith('.html') ? [path] : [];
  }));
  return results.flat();
}

test('playlist buttons use service names except on Big Dig cards', async () => {
  let buttons = 0;
  let bigDigButtons = 0;
  for (const path of await htmlFiles(publicRoot)) {
    const html = await readFile(path, 'utf8');
    const tabs = [...html.matchAll(/<div class="tab-pane[^"]*" id="([^"]+)">/g)];
    const decadePage = /\/music\/faves\/(?:70s|80s|90s|00s|10s|20s)\/index\.html$/.test(path);
    for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
      const [, attributes, content] = match;
      const href = attributes.match(/\bhref\s*=\s*["']([^"']*)["']/i)?.[1] || '';
      const playlist = /(?:spotify\.com\/.*playlist|music\.apple\.com\/.*playlist)/i.test(href)
        || /icon-(?:spotify|apple-music)\b/i.test(attributes);
      if (!playlist || !/\bbtn\b/i.test(`${attributes} ${content}`)) continue;
      const text = content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
      const pane = tabs.findLast(tab => tab.index < match.index)?.[1];
      const bigDig = decadePage && pane === 'abigdig';
      const service = /spotify\.com\/|icon-spotify\b/i.test(`${href} ${attributes}`) ? 'Spotify' : 'Apple Music';
      assert.equal(text, bigDig ? 'Open' : `Open in ${service}`, `${path} playlist button has the wrong label`);
      if (bigDig) {
        assert.match(attributes, /aria-label="/, `${path} Big Dig button needs an accessible service label`);
        bigDigButtons++;
      }
      buttons++;
    }
  }
  assert.ok(buttons > 0, 'playlist buttons should be checked');
  assert.ok(bigDigButtons > 0, 'Big Dig playlist buttons should be checked');
});
