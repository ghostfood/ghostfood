import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

test('2010s A-Z index has numeric positions and an empty UK chart peak column', async () => {
  const html = await readFile(new URL('../public/music/faves/10s/index.html', import.meta.url), 'utf8');
  const table = html.match(/<table\b[^>]*id="faves1019"[^>]*>([\s\S]*?)<\/table>/);
  assert.ok(table, 'A-Z table is present');

  const headers = [...table[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)]
    .map(([, header]) => header.replace(/<[^>]*>/g, '').trim());
  assert.deepEqual(headers, ['Artist', 'Title', 'Year', 'Position in list(s)', 'UK chart peak', 'Type', 'Notes']);

  const body = table[1].match(/<tbody>([\s\S]*?)<\/tbody>/);
  assert.ok(body, 'A-Z table has a body');
  const rows = [...body[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)];
  assert.ok(rows.length > 0, 'A-Z table has tracks');
  for (const [, row] of rows) {
    const cells = [...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map(([, cell]) => cell);
    assert.equal(cells.length, headers.length, 'row matches header count');
    assert.match(cells[3], /^\d+(?:; \d+)*$/, 'positions contain numbers without #');
    assert.equal(cells[4], '', 'UK chart peak is blank');
  }
});

test('2010s position column sorts numerically using the first listed rank', async () => {
  const html = await readFile(new URL('../public/music/faves/10s/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>\s*(\$\('#faves1019'\)\.dataTable\([\s\S]*?\);)\s*<\/script>/);
  assert.ok(script, 'A-Z DataTables configuration is present');

  let config;
  runInNewContext(script[1], {
    $: () => ({ dataTable: options => { config = options; } })
  });
  const column = config.columnDefs.find(option => option.targets === 3);
  assert.ok(column, 'position column has a sort renderer');
  const values = ['100', '10', '2', '63; 45', '52; 42', '1'];
  const sortValue = value => column.render(value, 'sort');
  assert.deepEqual([...values].sort((a, b) => sortValue(a) - sortValue(b)),
    ['1', '2', '10', '52; 42', '63; 45', '100']);
  assert.deepEqual([...values].sort((a, b) => sortValue(b) - sortValue(a)),
    ['100', '63; 45', '52; 42', '10', '2', '1']);
  assert.equal(column.render('63; 45', 'type'), 63);
  assert.equal(column.render('63; 45', 'display'), '63; 45');
  assert.equal(column.render('63; 45', 'filter'), '63; 45');
});
