import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('2020s combined list precedes categories and is the default tab', async () => {
  const html = await readFile(new URL('../public/music/faves/20s/index.html', import.meta.url), 'utf8');
  assert.match(html, /href="#top-tracks" class="active" data-toggle="tab">Combined list<\/a>[\s\S]*href="#categories" data-toggle="tab">Favourites by category<\/a>/);
  assert.match(html, /<div class="tab-pane active" id="top-tracks">[\s\S]*?<ol class="boxed auto-grid auto-grid-3 grid-gap-1">[\s\S]*?<\/ol>[\s\S]*?<div class="tab-pane" id="categories">/);
  assert.match(html, /favourites-tabs\.js/);
});

test('combined list has styled track cards', async () => {
  const html = await readFile(new URL('../public/music/faves/20s/index.html', import.meta.url), 'utf8');
  const list = html.match(/<ol class="boxed auto-grid auto-grid-3 grid-gap-1">([\s\S]*?)<\/ol>/);
  assert.ok(list);
  const cards = [...list[1].matchAll(/<li class="d-flex flex-row-reverse">([\s\S]*?)<\/li>/g)];
  assert.ok(cards.length > 0);
  assert.equal(cards.length, [...list[1].matchAll(/<li\b/g)].length);
  for (const [, card] of cards) {
    assert.match(card, /<div class="width-50 d-inline-flex justify-content-end"><div class="img-track"><img src="[^"]+" alt="[^"]*"><\/div><\/div>/);
    assert.match(card, /<span>[^<]+<\/span><p class="text-muted m-0 p-0 py-1">[^<]+<\/p>/);
    assert.match(card, /<div class="mt-1 text-muted">(?:\d{4}|TBC)<\/div>/);
    assert.match(card, /<div class="badge badge-xs ml-1 [^"]+">[^<]+<\/div>/);
  }
});

test('ranks 100 through 52 appear at their numbered positions without duplicate entries', async () => {
  const html = await readFile(new URL('../public/music/faves/20s/index.html', import.meta.url), 'utf8');
  const list = html.match(/<ol class="boxed auto-grid auto-grid-3 grid-gap-1">([\s\S]*?)<\/ol>/);
  assert.ok(list);
  const cards = [...list[1].matchAll(/<li class="d-flex flex-row-reverse">([\s\S]*?)<\/li>/g)]
    .map(([, card]) => {
      const match = card.match(/<span>([^<]+)<\/span><p class="text-muted m-0 p-0 py-1">([^<]+)<\/p>/);
      assert.ok(match);
      return { title: match[1], artist: match[2] };
    });
  const expected = [
    ["Raye", "Genesis"],
    ["Deadmau5, The Neptunes", "Pomegranate"],
    ["Agnes", "Here Comes The Night"],
    ["Ariana Grande", "Yes, And?"],
    ["Groove Armada, She Keeps Bees", "Edge Of The Horizon"],
    ["Gendema", "Sudestada"],
    ["Arrow Aftab", "Raat Ki Rani"],
    ["Baby Rose", "Go"],
    ["Yazmin Lacey", "Late Night People"],
    ["Sassy 009", "Mystery Boy"],
    ["Kuedo", "Infinite Window"],
    ["Low", "I Can Wait"],
    ["Foxing", "Greyhound"],
    ["Mondo Grosso, Ryuichi Sakamoto, Hikari Mitsushima", "In This World"],
    ["Jenny Hval", "American Coffee"],
    ["Tennis", "Need Your Love"],
    ["Tame Impala", "Breathe Deeper"],
    ["Kadhja Bonet", "For You"],
    ["Ms. Ray", "Signs"],
    ["Mui Zyu", "Ghost With A Peach Skin"],
    ["Alan Palomo", "Stay At Home DJ"],
    ["Elkka, John Carroll Kirby", "Passionfruit"],
    ["Kiwi, Bestley", "Hello Echo"],
    ["Christine & The Queens", "Tears Can Be So Soft"],
    ["Caroline Polachek", "Welcome To My Island"],
    ["Brothertiger", "Heaven"],
    ["Becky And The Birds", "Wondering"],
    ["Yves Tumor", "Kerosene!"],
    ["Vanishing Twin", "Phase One Million"],
    ["Melody’s Echo Chamber", "Personal Message"],
    ["The War On Drugs, Lucius", "I Don’t Live Here Anymore"],
    ["Jungle", "Keep Moving"],
    ["Lost Horizons, Ural Thomas", "In Quiet Moments"],
    ["Jam City", "Cruel World"],
    ["Kenza, Ami Faku", "Sihlobo Sami"],
    ["Alif Hilal", "Tendril"],
    ["Mice Parade", "Eisa Dancers"],
    ["Pearly Drops", "Call For Help"],
    ["Leon Vynehall", "Mothra"],
    ["Art School Girlfriend", "Helm (Tony Njoku Remix)"],
    ["Real Lies", "Boss Trick"],
    ["Ztella & Redenho", "Up And Away"],
    ["Klo Pelgag", "A L’ombre Des Cypres"],
    ["Yola", "Dancing Away In Tears"],
    ["Kilo Kish", "American Gurl"],
    ["Jessie Ware", "Spotlight"],
    ["Barry Can’t Swim", "How It Feels"],
    ["Sbtrkt", "Bet You Never"],
    ["Glass Animals", "It’s All So Incredibly Loud (Kelly Lee Owens Remix)"]
  ];
  assert.equal(expected.length, 49);
  const normalize = value => value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const decoded = value => value.replace(/&amp;/g, '&');
  const normalizedCards = cards.map(({ artist, title }) => ({
    artist: normalize(decoded(artist)),
    title: normalize(decoded(title))
  }));
  assert.ok(cards.length >= 100);
  for (const [index, [artist, title]] of expected.entries()) {
    const rank = 100 - index;
    assert.deepEqual(normalizedCards[rank - 1], { artist: normalize(artist), title: normalize(title) }, `rank ${rank}`);
    assert.equal(normalizedCards.filter(card => card.title === normalize(title)).length, 1, `${title} appears once`);
  }
  assert.deepEqual(normalizedCards[99], { artist: normalize('Raye'), title: normalize('Genesis') });
});

test('combined-list category badges use title case and decade-standard category colors', async () => {
  const html = await readFile(new URL('../public/music/faves/20s/index.html', import.meta.url), 'utf8');
  const list = html.match(/<ol class="boxed auto-grid auto-grid-3 grid-gap-1">([\s\S]*?)<\/ol>/)?.[1];
  assert.ok(list);
  const categories = new Map([
    ['Hit Single', 'hue-outline-spinlite'],
    ['Non-Hit Single', 'hue-outline-tanglite'],
    ['Non-Single', 'hue-outline-tanzlite'],
    ['Remix', 'hue-outline-chamlite'],
    ['Instrumental', 'hue-outline-emerlite'],
    ['Tbc', 'text-muted']
  ]);
  const badges = [...list.matchAll(/<div class="badge badge-xs ml-1 ([^"]+)">([^<]+)<\/div>/g)];
  assert.ok(badges.length > 0);
  for (const [, style, label] of badges) {
    assert.equal(categories.get(label), style, `${label} uses the expected category color`);
  }
  const configured = html.match(/id="track-year-summary"[^>]*data-categories="([^"]+)"/)?.[1].split('|');
  assert.deepEqual(configured, ['HIT SINGLE', 'NON-HIT SINGLE', 'NON-SINGLE', 'REMIX', 'INSTRUMENTAL', 'TBC']);
});
