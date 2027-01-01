import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('debut badges replace debut icons and remain beside artists', async () => {
  const years = [...Array.from({ length: 10 }, (_, i) => 90 + i), ...Array.from({ length: 10 }, (_, i) => `0${i}`)];
  let count = 0;
  for (const year of years) {
    const html = await readFile(new URL(`../public/ultramix/${year}.html`, import.meta.url), 'utf8');
    assert.doesNotMatch(html, /\bicons-d(?:pr|p|r)?\b/, `${year}: old debut icon remains`);
    assert.doesNotMatch(html, /<span\b[^>]*class="[^"]*\bicons\b/, `${year}: icon span remains`);
    assert.doesNotMatch(html, /\bid="tracklist-key"/, `${year}: tracklist key remains`);
    const entries = [...html.matchAll(/<li\b[^>]*>[\s\S]*?<\/li\s*>/gi)].map(([entry]) => entry);
    for (const entry of entries) {
      const badges = [...entry.matchAll(/<div class="debut-badge">Debut<\/div>/g)];
      assert.ok(badges.length <= 1, `${year}: ${entry}`);
      if (badges.length) {
        assert.match(entry, /<\/span>\s*[^<\s][^<]*\s+<div class="debut-badge">Debut<\/div>\s*(?:<br\s*\/?>\s*)?<\/li\s*>/i);
        count++;
      }
    }
  }
  assert.equal(count, 1852);
});

test('each mix avoids repeating debut badges on later lead credits', async () => {
  const years = Array.from({ length: 20 }, (_, i) => String((1990 + i) % 100).padStart(2, '0'));
  const artistKey = name => name.toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/&amp;/g, '&')
    .replace(/\bthe\s+/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
  for (const year of years) {
    const html = await readFile(new URL(`../public/ultramix/${year}.html`, import.meta.url), 'utf8');
    const chapters = [...html.matchAll(/<section\b[^>]*\bclass=["'][^"']*\btab-pane\b[^"']*["'][^>]*>([\s\S]*?)<\/section\s*>/gi)];
    assert.ok(chapters.length, `${year}: missing chapters`);
    const seen = new Set();
    for (const [, chapter] of chapters) {
      let parsedBadges = 0;
      for (const [entry] of chapter.matchAll(/<li\b[^>]*>[\s\S]*?<\/li\s*>/gi)) {
        if (!entry.includes('class="tracktitle"')) continue;
        const hasBadge = entry.includes('class="debut-badge"');
        if (hasBadge) parsedBadges++;
        const credit = entry.slice(entry.lastIndexOf('</span>') + 7)
          .replace(/<[^>]*>/g, ' ')
          .replace(/\bDebut\b/, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (!credit) {
          assert.equal(hasBadge, false, `${year}: badge has no readable credit`);
          continue;
        }
        const guest = credit.match(/\(\s*(?:ft\.?|feat\.?)\s+([^)]*)\)/i);
        const leads = credit.replace(/\s*\(\s*(?:ft\.?|feat\.?)\s+[^)]*\)/ig, '')
          .trim().split(/\s+vs\.?\s+/i);
        if (leads.every(name => seen.has(artistKey(name)))) {
          assert.equal(hasBadge, false, `${year}: repeated credit has a debut badge: ${credit}`);
        }
        for (const name of [...leads, ...(guest ? guest[1].split(/\s+(?:&|&amp;)\s+|,\s*/) : [])]) {
          seen.add(artistKey(name));
        }
      }
      assert.equal(parsedBadges, (chapter.match(/class="debut-badge"/g) || []).length, `${year}: unreadable badge`);
    }
  }
});

test('Ultramix 90 badges appear only on the earliest lead credit', async () => {
  const html = await readFile(new URL('../public/ultramix/90.html', import.meta.url), 'utf8');
  const chapters = [...html.matchAll(/<section\b[^>]*id="tab\d+"[^>]*>([\s\S]*?)<\/section>/g)];
  assert.equal(chapters.length, 5);
  const seen = new Set();
  const badges = new Map();
  let repeated = 0;
  for (const [, chapter] of chapters) {
    for (const [entry] of chapter.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)) {
      if (!entry.includes('class="tracktitle"')) continue;
      const credit = entry.slice(entry.lastIndexOf('</span>') + 7)
        .replace(/<[^>]*>/g, ' ')
        .replace(/\bDebut\b/, '')
        .replace(/\s+/g, ' ')
        .trim();
      const guest = credit.match(/\(\s*(?:ft\.?|feat\.?)\s+([^)]*)\)/i);
      const leads = credit.replace(/\s*\(\s*(?:ft\.?|feat\.?)\s+[^)]*\)/ig, '')
        .trim().split(/\s+vs\.?\s+/i);
      const hasBadge = entry.includes('class="debut-badge"');
      if (leads.every(name => seen.has(name.toLowerCase()))) {
        assert.equal(hasBadge, false, `Repeated credit has a debut badge: ${credit}`);
        repeated++;
      }
      if (!badges.has(credit)) badges.set(credit, hasBadge);
      for (const name of [...leads, ...(guest ? guest[1].split(/\s+&\s+|,\s*/) : [])]) {
        seen.add(name.toLowerCase());
      }
    }
  }
  assert.equal(repeated, 33);
  for (const credit of ['Adamski (ft. Seal)', 'MC Tunes vs 808 State', 'The KLF (ft. The Children Of The Revolution)']) {
    assert.equal(badges.get(credit), true, `${credit} retains its first badge`);
  }
  for (const credit of ['Seal', 'Deee-Lite (ft. Bootsy Collins & Q-Tip)']) {
    assert.equal(badges.get(credit), false, `${credit} appeared earlier`);
  }
});

test('Ultramix 9802 identifies new credits without repeating earlier appearances', async () => {
  const html = await readFile(new URL('../public/ultramix/98.html', import.meta.url), 'utf8');
  const chapter = html.match(/<section\b[^>]*id="tab03"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(chapter);
  const entries = [...chapter.matchAll(/<li\b[^>]*>[\s\S]*?<\/li\s*>/gi)].map(([entry]) => entry);
  const hasBadge = artist => {
    const entry = entries.find(item => item.includes(`</span>${artist}\n`) || item.includes(`</span>${artist} <div class="debut-badge">`));
    assert.ok(entry, `missing credit: ${artist}`);
    return entry.includes('class="debut-badge"');
  };
  for (const artist of ['Sylk 130', 'Theo Parrish', 'Herbert, Dani Siciliano', 'Norma Jean Bell', 'Move D',
    'Sasse', 'William S. Burroughs', '16B', 'Hot Toddy', 'Crazy P', 'WUZ (Alex Gopher)', 'King Kooba',
    'Abacus', 'Telex', 'Pépé Bradock', "D'Menace", 'Minimal Funk', 'Alan Braxe', 'Scott Grooves',
    'Gentleman Thief', 'Jask', 'François Kervorkian']) {
    assert.equal(hasBadge(artist), true, artist);
  }
  for (const artist of ['Wamdue Project', 'Depth Charge', 'Roy Davis Jr.', 'Towa Tei, Yavahn',
    'Paperclip People (Carl Craig)', 'The Aloof', 'Björk', 'Deep Dish', 'Ian Pooley', 'Johnick']) {
    assert.equal(hasBadge(artist), false, artist);
  }
});
