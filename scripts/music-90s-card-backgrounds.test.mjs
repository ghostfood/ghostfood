import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';

test('1990s Time Zones cards use their designated local images', async () => {
  const html = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const group = html.match(/<div class="row pb-4" aria-label="1990s Time Zones">([\s\S]*?)<div class="row pb-4" aria-label="1980s Time Zones">/)?.[1];
  assert.ok(group);
  const expected = {
    'top-tracks': 'saintetienne92',
    categories: 'underworld96',
    favourites9599: 'massiveattack98',
    favourites9094: 'depechemode90',
    atoz: 'klf',
    abigdig: 'juanatkins90'
  };
  const cards = [...group.matchAll(/<a href="\/music\/faves\/90s\/#([^"]+)"[^>]*>\s*<div class="box-pictorial-bg bg-music-0000" style="background-image:url\('\.\.\/img\/music\/faces\/face-([^']+)\.jpg'\);"><\/div>/g)];
  assert.equal(cards.length, Object.keys(expected).length);
  const seen = new Set();
  for (const [, tab, image] of cards) {
    assert.ok(Object.hasOwn(expected, tab));
    assert.ok(!seen.has(tab));
    seen.add(tab);
    assert.equal(image, expected[tab]);
    await access(new URL(`../public/img/music/faces/face-${image}.jpg`, import.meta.url));
  }
});

test('specified 1980s Time Zones cards use their designated local images', async () => {
  const html = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const group = html.match(/<div class="row pb-4" aria-label="1980s Time Zones">([\s\S]*?)<div class="row pb-4" aria-label="1970s Time Zones">/)?.[1];
  assert.ok(group);
  const expected = {
    'top-tracks': 'petshopboys86',
    categories: 'softcell',
    favourites8589: 'madonna',
    favourites8084: 'prince84',
    atoz: 'adam',
    abigdig: '808state90'
  };
  const cards = [...group.matchAll(/<a href="\/music\/faves\/80s\/#([^"]+)"[^>]*>\s*<div class="box-pictorial-bg bg-music-0000" style="background-image:url\('\.\.\/img\/music\/faces\/face-([^']+)\.jpg'\);"><\/div>/g)];
  assert.equal(cards.length, Object.keys(expected).length);
  const seen = new Set();
  for (const [, tab, image] of cards) {
    assert.ok(Object.hasOwn(expected, tab));
    assert.ok(!seen.has(tab));
    seen.add(tab);
    assert.equal(image, expected[tab]);
    await access(new URL(`../public/img/music/faces/face-${image}.jpg`, import.meta.url));
  }
});

test('specified 2010s Time Zones cards use their designated local images', async () => {
  const html = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const group = html.match(/<div class="row pb-4" aria-label="2010s Time Zones">([\s\S]*?)<div class="row pb-4" aria-label="2000s Time Zones">/)?.[1];
  assert.ok(group);
  for (const [tab, image] of Object.entries({ categories: 'laurelhalo', abigdig: 'grace' })) {
    assert.ok(group.includes(`<a href="/music/faves/10s/#${tab}" class="card box-pictorial">\n          <div class="box-pictorial-bg bg-music-0000" style="background-image:url('../img/music/faces/face-${image}.jpg');"></div>`));
    await access(new URL(`../public/img/music/faces/face-${image}.jpg`, import.meta.url));
  }
});

test('specified 2000s Time Zones cards use their designated local images', async () => {
  const html = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const group = html.match(/<div class="row pb-4" aria-label="2000s Time Zones">([\s\S]*?)<div class="row pb-4" aria-label="1990s Time Zones">/)?.[1];
  assert.ok(group);
  const expected = {
    'top-tracks': 'theknife',
    categories: 'daftpunk01',
    favourites0509: 'rihanna',
    favourites0004: 'beyonce'
  };
  for (const [tab, image] of Object.entries(expected)) {
    assert.ok(group.includes(`<a href="/music/faves/00s/#${tab}" class="card box-pictorial">\n          <div class="box-pictorial-bg bg-music-0000" style="background-image:url('../img/music/faces/face-${image}.jpg');"></div>`));
    await access(new URL(`../public/img/music/faces/face-${image}.jpg`, import.meta.url));
  }
});

test('specified 1970s Time Zones cards use their designated local images', async () => {
  const html = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const group = html.match(/<div class="row pb-4" aria-label="1970s Time Zones">([\s\S]*?)<\/section>/)?.[1];
  assert.ok(group);
  const cards = [...group.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map(match => match[1]);
  const expected = [
    ['Favourites by category<br>1970-1979', 'bowie75'],
    ['Index of Tracks<br>1970-1974', 'diana'],
    ['100 Favourite Hits<br>1975-1979', 'donna'],
    ['100 Favourite Hits<br>1970-1974', 'jones']
  ];
  for (const [title, image] of expected) {
    const matches = cards.filter(card => card.includes(`<div class="subject-title">${title}</div>`));
    assert.equal(matches.length, 1, title);
    assert.ok(matches[0].includes(`style="background-image:url('../img/music/faces/face-${image}.jpg');"`));
    await access(new URL(`../public/img/music/faces/face-${image}.jpg`, import.meta.url));
  }
});
