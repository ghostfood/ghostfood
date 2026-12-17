import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('decade A-Z tables have a Notes column and matching cells', async () => {
  for (const [decade, id] of [
    ['70s', 'faves7079'],
    ['80s', 'faves8089'],
    ['90s', 'faves9099'],
    ['00s', 'faves0009'],
    ['10s', 'faves1019']
  ]) {
    const html = await readFile(new URL(`../public/music/faves/${decade}/index.html`, import.meta.url), 'utf8');
    const table = html.match(new RegExp(`<table\\b[^>]*id="${id}"[^>]*>([\\s\\S]*?)</table>`));
    assert.ok(table, `${decade} A-Z table exists`);
    const headers = [...table[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)]
      .map(([, header]) => header.replace(/<[^>]*>/g, '').trim());
    assert.equal(headers.at(-1), 'Notes', `${decade} ends with Notes`);

    const body = table[1].match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/);
    assert.ok(body, `${decade} has a table body`);
    const rows = [...body[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)];
    assert.ok(rows.length, `${decade} has track rows`);
    for (const [, row] of rows) {
      const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)];
      assert.equal(cells.length, headers.length, `${decade} row has a cell for each header`);
    }
  }
});
