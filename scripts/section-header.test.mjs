import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { availableSectionIcons, headerEnd, headerPages, headerStart, renderSectionHeader, replaceSectionHeader, resolveSectionIcon } from './section-header.mjs';

const defaultIcon = 'icon-ghostfood.png';

test('renders the appropriate content for each section', () => {
  const design = renderSectionHeader('design', defaultIcon);
  const music = renderSectionHeader('music', defaultIcon);
  for (const header of [design, music]) {
    assert.match(header, /ghostfood\.uk/);
    assert.match(header, /src="\.\.\/img\/icon-ghostfood\.png"/);
    assert.match(header, /<span class="ghostfood-icon me-1"><img[^>]+><\/span>/);
  }
  assert.match(design, /\/<\/span>Design/);
  assert.match(design, /mannionsteve121 @ protonmail\.com/);
  assert.doesNotMatch(design, /id="nav-inner"/);
  assert.match(music, /\/<\/span>Music/);
  assert.match(music, /id="nav-inner"/);
  assert.match(music, /href="ukcharthits\/"/);
  assert.match(music, /href="tracks\/">Tracks<\/a>/);
  assert.doesNotMatch(music, /protonmail/);
  assert.throws(() => renderSectionHeader('other'), /Unknown section/);
  assert.throws(() => renderSectionHeader('design', 'icon-ghostfood-music.png'), /Invalid header icon/);
  assert.match(renderSectionHeader('design', 'icon-ghostfood-design.png'), /src="\.\.\/img\/icon-ghostfood-design\.png"/);
  assert.match(renderSectionHeader('music', 'icon-ghostfood-music.png'), /src="\.\.\/img\/icon-ghostfood-music\.png"/);
});

test('selects available section icons or the shared fallback', () => {
  const icons = new Set([defaultIcon, 'icon-ghostfood-design.png', 'icon-ghostfood-statjam.png']);
  assert.equal(resolveSectionIcon('design', icons), 'icon-ghostfood-design.png');
  assert.equal(resolveSectionIcon('music', icons), defaultIcon);
  assert.equal(resolveSectionIcon('statjam', icons), 'icon-ghostfood-statjam.png');
  icons.add('icon-ghostfood-music.png');
  assert.equal(resolveSectionIcon('music', icons), 'icon-ghostfood-music.png');
  assert.throws(() => resolveSectionIcon('other', icons), /Unknown section/);
});

test('renders a nested Music header with the subpage menu', () => {
  const options = { imagePrefix: '../../img/', includeDetails: false };
  const header = renderSectionHeader('music', 'icon-ghostfood-music.png', options);
  assert.match(header, /src="\.\.\/\.\.\/img\/icon-ghostfood-music\.png"/);
  assert.match(header, /\/<\/span><a href="\/music">Music<\/a>/);
  assert.match(header, /aria-label="Music sections"/);
  assert.match(header, /id="show-menu" aria-label="Show music menu"/);
  const links = [...header.matchAll(/<li><a href="([^"]+)">([^<]+)<\/a><\/li>/g)]
    .map(([, href, title]) => [href, title]);
  assert.deepEqual(links, [
    ['/music/artists/', 'Artists'],
    ['/music/faves/', 'Faves'],
    ['/music/tracks/', 'Tracks'],
    ['/music/ukcharthits/', 'UK Chart hits'],
    ['/ultramix', 'Ultramix'],
    ['/music/videos/', 'Videos'],
  ]);
  assert.doesNotMatch(header, /href="#favourites"|href="ukcharthits\/"|>More<\/a>/);
  const html = `before\n${headerStart}\nold\n${headerEnd}\nafter`;
  const result = replaceSectionHeader(html, 'music', 'icon-ghostfood-music.png', options);
  assert.equal(result, `before\n${header}\nafter`);
  assert.equal(replaceSectionHeader(result, 'music', 'icon-ghostfood-music.png', options), result);
  for (const pagePath of ['/music/videos', '/music/videos/', '/music/videos/index.html', '/music/tracks', '/music/tracks/', '/music/tracks/index.html']) {
    assert.equal(new URL('../../img/icon-ghostfood-music.png', `https://example.test${pagePath}`).pathname, '/img/icon-ghostfood-music.png');
  }
});

test('replaces only the marked header and rejects invalid markers', () => {
  const html = `before\n${headerStart}\nold\n${headerEnd}\nafter`;
  const result = replaceSectionHeader(html, 'music', defaultIcon);
  assert.equal(result, `before\n${renderSectionHeader('music', defaultIcon)}\nafter`);
  assert.equal(replaceSectionHeader(result, 'music', defaultIcon), result);
  for (const invalid of ['', headerStart, `${headerEnd}${headerStart}`, html + headerStart, html + headerEnd]) {
    assert.throws(() => replaceSectionHeader(invalid, 'music', defaultIcon), /Expected exactly one/);
  }
});

test('all configured pages have an up-to-date shared header', async () => {
  const icons = await availableSectionIcons();
  for (const { path, section, ...options } of headerPages) {
    const html = await readFile(new URL(`../public/${path}/index.html`, import.meta.url), 'utf8');
    const icon = resolveSectionIcon(section, icons);
    assert.equal(replaceSectionHeader(html, section, icon, options), html, `${path}: shared header`);
  }
});

test('Music subpages use the shared nested header and title', async () => {
  const paths = ['music/videos', 'music/tracks', 'music/artists', 'music/faves', ...['70s', '80s', '90s', '00s', '10s', '20s'].map((page) => `music/faves/${page}`), 'music/ukcharthits'];
  const icon = resolveSectionIcon('music', await availableSectionIcons());
  for (const path of paths) {
    const config = headerPages.find((page) => page.path === path);
    assert.ok(config, `${path} has a generated header`);
    const html = await readFile(new URL(`../public/${path}/index.html`, import.meta.url), 'utf8');
    assert.match(html, /<header class="header-lg w-100 music-section-header">/);
    assert.match(html, /href="(?:\.\.\/)+css\/music-section-header\.css"/);
    assert.match(html, /family=Inter\+Tight/);
    assert.match(html, /<h1\b[^>]*class="music-page-title"/);
    assert.equal(replaceSectionHeader(html, 'music', icon, config), html);
    for (const suffix of ['', '/', '/index.html']) {
      assert.equal(new URL(`${config.imagePrefix}${icon}`, `https://example.test/${path}${suffix}`).pathname, `/img/${icon}`);
    }
  }
});

test('Ultramix index uses the shared Music subpage header', async () => {
  const config = headerPages.find((page) => page.path === 'ultramix');
  assert.ok(config);
  const html = await readFile(new URL('../public/ultramix/index.html', import.meta.url), 'utf8');
  const icon = resolveSectionIcon('music', await availableSectionIcons());
  assert.match(html, /<header class="header-lg w-100 music-section-header">/);
  assert.match(html, /href="\.\.\/css\/music-section-header\.css"/);
  assert.match(html, /href="\.\.\/css\/ghostfood-icon\.css"/);
  assert.match(html, /href="\.\.\/css\/ghostfood\.css"/);
  assert.match(html, /href="\.\.\/css\/ghostfood-music\.css"/);
  assert.ok(html.indexOf('href="../css/ghostfood.css"') < html.indexOf('href="../ultramix/css/ultramix.css"'));
  const inlineStyles = html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/)?.[1];
  assert.ok(inlineStyles);
  assert.match(inlineStyles, /\.music-section-header #nav-inner ul\s*\{[^}]*font-size:\s*1rem;/);
  assert.match(inlineStyles, /\.music-section-header #nav-inner li a\s*\{[^}]*text-align:\s*center;[^}]*border-radius:\s*50px;/);
  assert.match(inlineStyles, /\.music-section-header #nav-inner li a:hover\s*\{[^}]*background-color:\s*rgba\(0,250,250,\.25\);[^}]*transition:\s*all \.5s ease;/);
  assert.match(inlineStyles, /\.music-section-header > \.container > \.row,\s*\.ultramix-index-content > \.row\s*\{[^}]*max-width:\s*1200px;/);
  assert.match(inlineStyles, /@media screen and \(min-width: 1600px\)\s*\{\s*\.music-section-header > \.container > \.row,\s*\.ultramix-index-content > \.row\s*\{[^}]*max-width:\s*1440px;/);
  assert.match(html, /<div class="container container-xl ultramix-index-content">/);
  assert.match(html, /<h1\b[^>]*>Ultramix<\/h1>/);
  assert.equal(replaceSectionHeader(html, 'music', icon, config), html);
  for (const suffix of ['', '/', '/index.html']) {
    const url = `https://example.test/ultramix${suffix}`;
    assert.equal(new URL(`${config.imagePrefix}${icon}`, url).pathname, `/img/${icon}`);
    assert.equal(new URL('../ultramix/css/ultramix.css', url).pathname, '/ultramix/css/ultramix.css');
    assert.equal(new URL('../css/music-section-header.css', url).pathname, '/css/music-section-header.css');
    assert.equal(new URL('../css/ghostfood-icon.css', url).pathname, '/css/ghostfood-icon.css');
  }
});

test('shared styles exclude Ultramix cards without excluding other cards', async () => {
  const css = await readFile(new URL('../public/css/ghostfood.css', import.meta.url), 'utf8');
  for (const selector of [
    'a.card:not(:where(.ultramix-index-content .card))',
    'a:not(:where(.ultramix-index-content .card)):hover',
    '.card:not(:where(.ultramix-index-content .card))',
    'p:not(:where(.ultramix-index-content .card p))',
    '.card-body:not(:where(.ultramix-index-content .card-body))',
    'p.card-text:not(:where(.ultramix-index-content .card-text))',
    '.card-body:not(:where(.ultramix-index-content .card-body))::after'
  ]) {
    assert.ok(css.includes(selector), `${selector} is excluded only within Ultramix index content`);
  }
});

test('Artists page and data use the new location and the old page redirects', async () => {
  const page = await readFile(new URL('../public/music/artists/index.html', import.meta.url), 'utf8');
  const redirect = await readFile(new URL('../public/music/faves/artists/index.html', import.meta.url), 'utf8');
  const json = JSON.parse(await readFile(new URL('../public/music/artists/array-artists.txt', import.meta.url), 'utf8'));
  const artists = Array.isArray(json) ? json : json.data;
  assert.ok(artists.length > 0);
  assert.match(page, /const dataUrl = '\/music\/artists\/array-artists\.txt'/);
  assert.doesNotMatch(page, /\.\.\/\.\.\/\.\.\//);
  for (const artist of artists) {
    if (artist.image && !/^https?:\/\//i.test(artist.image)) {
      assert.equal(new URL(artist.image, 'https://example.test/music/artists/').pathname, '/img/img_placeholder.svg');
    }
  }
  assert.match(redirect, /http-equiv="refresh" content="0; url=\/music\/artists\/"/);
  assert.match(redirect, /href="\/music\/artists\/"/);
});
