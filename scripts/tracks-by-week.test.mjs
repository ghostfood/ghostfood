import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Tracks by week has populated 2026 weeks, earlier ISO weeks and five editable track cells', async () => {
  const html = await readFile(new URL('../public/music/tracks/index.html', import.meta.url), 'utf8');
  assert.match(html, /href="#tracks-by-week"[^>]*data-toggle="tab"[^>]*>Tracks by week<\/a>/);
  const table = html.match(/<div class="tab-pane" id="tracks-by-week"[^>]*>[\s\S]*?<table id="weekly-tracks"[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const headers = [...table.matchAll(/<th scope="col">([^<]+)<\/th>/g)].map(match => match[1]);
  assert.deepEqual(headers, ['Week beginning Monday', ...Array.from({ length: 5 }, (_, i) => `Artist and track ${i + 1}`)]);
  const body = table.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1];
  assert.ok(body);
  const rows = [...body.matchAll(/<tr><td>W(\d{4})(\d{2}): (\d{4}-\d{2}-\d{2})<\/td>((?:<td(?: [^>]*)?>[\s\S]*?<\/td>){5})<\/tr>/g)];
  assert.equal((body.match(/<tr>/g) ?? []).length, rows.length);
  const datedTracks = [];
  let previousMonday = Infinity;
  const earlierWeeks = [];
  for (const [index, [, year, week, date, cells]] of rows.entries()) {
    const monday = new Date(`${date}T00:00:00Z`);
    assert.ok(monday.getTime() < previousMonday, `row ${index + 1} is in descending order`);
    previousMonday = monday.getTime();
    assert.equal(monday.getUTCDay(), 1);
    const thursday = new Date(monday.getTime() + 3 * 86400000);
    const isoYear = thursday.getUTCFullYear();
    const first = Date.UTC(isoYear, 0, 1);
    const isoWeek = Math.ceil(((thursday.getTime() - first) / 86400000 + 1) / 7);
    assert.equal(`${year}${week}`, `${isoYear}${String(isoWeek).padStart(2, '0')}`);
    if (year === '2026') {
      assert.match(cells, /<td(?: [^>]*)?>\s*[^<\s]/, `${date} has a track`);
    } else {
      earlierWeeks.push(monday.getTime());
    }
    for (const [, releaseDate, source, title] of cells.matchAll(/<td data-release-date="(\d{4}-\d{2}-\d{2})" data-release-source="([^"]+)">([^<]+)<\/td>/g)) {
      const release = Date.parse(`${releaseDate}T00:00:00Z`);
      assert.ok(release >= monday.getTime() && release < monday.getTime() + 7 * 86400000, `${title} is in its release week`);
      assert.match(source, /^https:\/\//);
      datedTracks.push(title);
    }
  }
  assert.equal(datedTracks.length, 47);
  assert.equal(new Set(datedTracks).size, 47);
  assert.equal(earlierWeeks.length, 3913 - 53);
  for (const [index, monday] of earlierWeeks.entries()) {
    assert.equal(monday, Date.UTC(2025, 11, 22) - index * 7 * 86400000);
  }
  assert.equal(rows.at(-1)[3], '1952-01-07');
  assert.match(html, /\$\('#weekly-tracks'\)\.DataTable\(\{[\s\S]*?order:\s*\[\[0,\s*'desc'\]\]/);
});
