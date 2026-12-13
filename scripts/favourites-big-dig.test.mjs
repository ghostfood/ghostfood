import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const decades = [
  ['70s', 1970, 10],
  ['80s', 1980, 10],
  ['90s', 1990, 10],
  ['00s', 2000, 10],
  ['10s', 2010, 10],
  ['20s', 2020, 7]
];

function cardContents(html, start) {
  const cards = [];
  const cardPattern = /<div class="card pos-rel box-pictorial(?: [^"]*)?">/g;
  cardPattern.lastIndex = start;
  let match;
  while ((match = cardPattern.exec(html))) {
    let depth = 1;
    const divPattern = /<\/?div\b[^>]*>/g;
    divPattern.lastIndex = cardPattern.lastIndex;
    let tag;
    while (depth && (tag = divPattern.exec(html))) depth += tag[0].startsWith('</') ? -1 : 1;
    assert.equal(depth, 0, 'card should have balanced divs');
    const card = html.slice(match.index, divPattern.lastIndex);
    if (!/subject-title">A \d{4}\s*<br\s*\/?>\s*Big Dig/.test(card)) break;
    cards.push(card);
    cardPattern.lastIndex = divPattern.lastIndex;
  }
  return cards;
}

test('decade pages expose year-specific Big Dig cards and safe playlist links', async () => {
  for (const [decade, startYear, count] of decades) {
    const html = await readFile(new URL(`../public/music/faves/${decade}/index.html`, import.meta.url), 'utf8');
    assert.match(html, /<li><a href="#abigdig" data-toggle="tab">A Big Dig<\/a>/, `${decade} tab should be enabled`);
    const pane = '<div class="tab-pane" id="abigdig">';
    assert.ok(html.includes(pane), `${decade} pane should be enabled`);
    const cards = cardContents(html, html.indexOf(pane));
    assert.equal(cards.length, count, `${decade} should have the expected number of cards`);
    assert.deepEqual(cards.map(card => Number(card.match(/subject-title">A (\d{4})/)[1])),
      Array.from({ length: count }, (_, index) => startYear + count - 1 - index));
    for (const card of cards) {
      if (decade === '00s' || decade === '20s') {
        assert.match(card, /class="box-pictorial-bg"/, `${decade} should retain its card images`);
      } else {
        assert.doesNotMatch(card, /box-pictorial-bg|bg-abigdig-\d{4}|<img\b|background-image/i,
          `${decade} card should not contain an image`);
      }
      for (const [icon, service] of [['spotify', 'Spotify'], ['apple-music', 'Apple Music']]) {
        const links = [...card.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*class="([^"]*)"[^>]*>[\s\S]*?<\/a>/g)]
          .filter(link => link[2].split(/\s+/).includes(`icon-${icon}`));
        assert.equal(links.length, 1, `${decade} card should have one ${service} control`);
        const [markup, href, classes] = links[0];
        if (href === '#') {
          assert.match(classes, /\bdisabled\b/);
          assert.match(markup, /aria-disabled="true"/);
          assert.match(markup, /playlist link not yet available/);
        } else {
          assert.match(href, icon === 'spotify' ? /^https:\/\/open\.spotify\.com\/playlist\// : /^https:\/\/music\.apple\.com\/.*\/playlist\//);
          assert.ok(decade === '20s' || (decade === '00s' && icon === 'spotify'),
            `${decade} should not retain copied 2020s playlist links`);
        }
      }
    }
  }
});
