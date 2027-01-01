import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('every mix has home and Ultramix links beside its year navigation', async () => {
  const years = Array.from({ length: 20 }, (_, i) => String((1990 + i) % 100).padStart(2, '0'));
  for (const year of years) {
    const html = await readFile(new URL(`../public/ultramix/${year}.html`, import.meta.url), 'utf8');
    const header = html.match(/<div id="top-banner-left"[^>]*>\s*<header>([\s\S]*?)<\/header>/)?.[1];
    assert.ok(header, `${year}: missing mix header`);
    const stylesheets = [...html.matchAll(/<link\b[^>]*\bhref="([^"]+)"[^>]*>/g)].map(([, href]) => href);
    const sharedStyles = ['../css/ghostfood.css', '../css/ghostfood-music.css', '../ultramix/css/ultramix.css', '../css/ghostfood-icon.css'];
    const start = stylesheets.indexOf(sharedStyles[0]);
    assert.notEqual(start, -1, `${year}: missing shared styles`);
    assert.deepEqual(stylesheets.slice(start, start + sharedStyles.length), sharedStyles, `${year}: shared stylesheet order`);
    assert.match(html, /family=Barlow\+Condensed:100,400,700,900/);
    assert.match(header, /href="\.\.\/index\.html" class="header-home-link[^"]*"/);
    assert.match(header, /<img src="\.\.\/img\/icon-ghostfood\.png" alt="">/);
    assert.match(header, /<a href="index\.html">Ultramix<\/a>/);
    assert.match(header, /<nav class="ultramix-year-nav" aria-label="Ultramix years">/);
    assert.match(header, /<label for="show-year-menu" class="show-menu"><\/label>\s*<input type="checkbox" id="show-year-menu" aria-label="Show Ultramix year menu" aria-controls="ultramix-year-menu">\s*<ul id="ultramix-year-menu">/);
    for (const id of ['show-year-menu', 'ultramix-year-menu']) {
      assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, `${year}: duplicate or missing ${id}`);
    }
    for (const target of years) {
      assert.match(header, new RegExp(`<a href="${target}\\.html"[^>]*>${target}<\\/a>`));
    }
    assert.match(header, new RegExp(`<a href="${year}\\.html" class="selected">${year}<\\/a>`));
  }
});

test('year header follows Music header spacing and has a scrollable mobile menu', async () => {
  const css = await readFile(new URL('../public/ultramix/css/ultramix.css', import.meta.url), 'utf8');
  assert.match(css, /#top-banner-left > header\s*\{[^}]*margin:\s*\.5rem 0 0;[^}]*padding:\s*0 \.25rem \.5rem;[^}]*border-bottom:\s*1px solid rgba\(255, 255, 255, \.35\)/);
  assert.match(css, /@media screen and \(min-width: 1200px\)\s*\{\s*#top-banner-left > header\s*\{\s*margin-top:\s*1\.5rem/);
  assert.match(css, /nav\.ultramix-year-nav input:checked \+ ul\s*\{[^}]*max-height:\s*100dvh;[^}]*overflow-y:\s*auto;/);
});

test('year links retain the circular bold style and wrap on mobile', async () => {
  const css = await readFile(new URL('../public/ultramix/css/ultramix.css', import.meta.url), 'utf8');
  assert.match(css, /nav\.ultramix-year-nav ul li\s*\{[^}]*font-family:\s*'Inter Tight'[^}]*font-weight:\s*700;[^}]*font-style:\s*italic;/);
  assert.match(css, /nav\.ultramix-year-nav ul li a\s*\{[^}]*aspect-ratio:\s*1;[^}]*border-radius:\s*50%;/);
  assert.match(css, /nav\.ultramix-year-nav input:checked \+ ul\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;/);
  assert.match(css, /nav\.ultramix-year-nav ul li\s*\{\s*flex:\s*0 0 32px;/);
  assert.match(css, /@media screen and \(min-width: 992px\)\s*\{[^}]*\}[^}]*nav\.ultramix-year-nav ul li\s*\{[^}]*max-width:\s*32px;/);
});

test('year link hover transition matches the Music navigation', async () => {
  const css = await readFile(new URL('../public/ultramix/css/ultramix.css', import.meta.url), 'utf8');
  assert.match(css, /nav\.ultramix-year-nav ul li a\s*\{[^}]*transition:\s*all \.5s ease;/);
});
