import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('1990s A-Z rows have numeric list positions', async () => {
  const html = await readFile(new URL('../public/music/faves/90s/index.html', import.meta.url), 'utf8');
  const table = html.match(/<table\b[^>]*id="faves9099"[^>]*>([\s\S]*?)<\/table>/);
  assert.ok(table, 'A-Z table exists');
  const body = table[1].match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/);
  assert.ok(body, 'A-Z table body exists');
  const rows = [...body[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)]
    .map(([, row]) => [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(([, cell]) => cell));
  assert.ok(rows.length, 'A-Z table contains tracks');
  for (const cells of rows) {
    assert.equal(cells.length, 7);
    assert.match(cells[3], /^\d+$/, `${cells[0]} - ${cells[1]} has a numeric position`);
  }
  const position = (artist, title) => {
    const matches = rows.filter(cells => cells[0] === artist && cells[1] === title);
    assert.equal(matches.length, 1, `${artist} - ${title} appears once`);
    return matches[0][3];
  };
  assert.equal(position('Carl Craig', 'Science Fiction'), '1');
  assert.equal(position('Josh Wink', 'Higher State Of Consciousness - Tweakin&#x27; Acid Funk mix'), '36');
  assert.equal(position('Depeche Mode', 'Enjoy the Silence'), '1');
});

test('1990s index does not repeat Instrumental after an Instrumentals position', async () => {
  const html = await readFile(new URL('../public/music/faves/90s/index.html', import.meta.url), 'utf8');
  const table = html.match(/<table\b[^>]*id="faves9099"[^>]*>([\s\S]*?)<\/table>/);
  assert.ok(table, 'A-Z table exists');
  assert.doesNotMatch(table[1], /<td\b[^>]*>[^<]*\bInstrumentals:\s*#?\d+[^<]*?; Instrumental(?=\s*(?:;|<\/td>))/i);
  assert.match(table[1], /<td>Hits: #19; Combined: #61; Instrumental<\/td>/);
});
