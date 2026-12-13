import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('70s five-year tabs include index hits in Hits ranking order and have unavailable playlist controls', async () => {
  const html = await readFile(new URL('../public/music/faves/70s/index.html', import.meta.url), 'utf8');
  const index = html.split('id="faves7079"')[1]?.split('</table>')[0];
  assert.ok(index);
  const indexHits = [];
  for (const [, row] of index.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(cell => cell[1]);
    if (cells.length !== 7) continue;
    const rank = cells[5].match(/(?:^|;\s*)Hits:\s*(\d+)/);
    if (!rank) continue;
    const year = cells[2].match(/^(197\d)\*?$/);
    assert.ok(year, `valid index year for ${cells[1]}`);
    indexHits.push({ rank: Number(rank[1]), year: year[1], title: cells[1], artist: cells[0] });
  }
  indexHits.sort((a, b) => a.rank - b.rank);
  assert.deepEqual(indexHits.map(hit => hit.rank), Array.from({ length: 100 }, (_, i) => i + 1));
  const normalize = value => value.replace(/&amp;/g, '&');
  const combined = html.split('<ol class="boxed auto-grid auto-grid-3 grid-gap-1">')[1]?.split('</ol>')[0];
  assert.ok(combined);
  const entries = [...combined.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)];
  assert.equal(entries.length, 100);
  const hitsByYear = new Map(Array.from({ length: 10 }, (_, i) => [String(1970 + i), []]));
  for (const [, entry] of entries) {
    if (!/>\s*HIT SINGLE\s*<\/div>/.test(entry)) continue;
    const track = entry.match(/<span(?: class="[^"]*")?>([\s\S]*?)<\/span>\s*<p class="text-muted m-0 p-0 py-1">([\s\S]*?)<\/p>\s*<div class="mt-1 text-muted">(\d{4})<\/div>/);
    assert.ok(track, 'combined-list hit has a title, artist and year');
    assert.ok(hitsByYear.has(track[3]), `unexpected hit year ${track[3]}`);
    hitsByYear.get(track[3]).push([track[1], track[2]]);
  }
  for (const [tab, title, firstYear] of [
    ['favourites7579', 'Favourite Hits 1975-1979', 1979],
    ['favourites7074', 'Favourite Hits 1970-1974', 1974]
  ]) {
    assert.ok(html.includes(`<a href="#${tab}" data-toggle="tab">${title}</a>`));
    const pane = html.split(`<div class="tab-pane" id="${tab}">`)[1]?.split('<div class="tab-pane')[0];
    assert.ok(pane, `${title} pane exists`);
    const years = [...pane.matchAll(/<div id="(197\d)" class="box box-dark rounded-sm">([\s\S]*?<\/ol>)/g)];
    assert.deepEqual(years.map(year => Number(year[1])), Array.from({ length: 5 }, (_, i) => firstYear - i));
    for (const [, year, content] of years) {
      assert.equal([...html.matchAll(new RegExp(`id="${year}"`, 'g'))].length, 1);
      assert.ok(content.includes(`Favourite Tracks Of ${year}`));
      const list = content.match(/<ol>([\s\S]*?)<\/ol>/)?.[1];
      assert.notEqual(list, undefined);
      const tracks = [...list.matchAll(/<li><span>([\s\S]*?)<\/span>\s*([\s\S]*?)<\/li>/g)]
        .map(([, track, artist]) => [track, artist]);
      const rankedHits = indexHits.filter(hit => hit.year === year).map(hit => [
        normalize(hit.title === 'Voodoo Chile' && hit.artist === 'Jimi Hendrix' ? 'Voodoo Child (Slight Return)' : hit.title),
        normalize(hit.artist)
      ]);
      assert.deepEqual(tracks.map(track => track.map(normalize)), rankedHits, `${year} index hits and ranking`);
      let position = 0;
      for (const expected of hitsByYear.get(year)) {
        const found = tracks.findIndex((track, i) => i >= position && track[0] === expected[0] && track[1] === expected[1]);
        assert.notEqual(found, -1, `${year}: ${expected.join(' - ')} should appear in combined-list order`);
        position = found + 1;
      }
      for (const service of ['Apple Music', 'Spotify']) {
        assert.match(content, new RegExp(`<a href="#"[^>]*\\bdisabled\\b[^>]*aria-disabled="true"[^>]*tabindex="-1"[^>]*>Open in ${service}</a>`));
      }
    }
  }
});
