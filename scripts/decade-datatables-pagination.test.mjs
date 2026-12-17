import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const pages = ['70s', '80s', '90s', '00s', '10s', '20s'];

test('decade DataTables show pagination above and below their tables', async () => {
  for (const decade of pages) {
    const html = await readFile(new URL(`../public/music/faves/${decade}/index.html`, import.meta.url), 'utf8');
    const configs = [...html.matchAll(/\.dataTable\s*\(\s*\{\s*dom:\s*'([^']+)'/g)];
    for (const [, dom] of configs) {
      const tableIndex = dom.indexOf('t');
      assert.notEqual(tableIndex, -1, `${decade} config contains the table`);
      assert.ok(dom.slice(0, tableIndex).includes('p'), `${decade} has pagination above`);
      assert.ok(dom.slice(tableIndex + 1).includes('p'), `${decade} has pagination below`);
    }
    if (['70s', '80s', '90s', '00s', '10s'].includes(decade)) {
      assert.ok(configs.length > 0, `${decade} DataTable config is present`);
    } else {
      assert.equal(configs.length, 0, `${decade} has no DataTable`);
    }
  }
});
