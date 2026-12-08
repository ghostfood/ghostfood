import test from 'node:test';
import assert from 'node:assert/strict';
import { headerEnd, headerStart, renderSectionHeader, replaceSectionHeader, resolveSectionIcon } from './section-header.mjs';

const defaultIcon = 'icon-ghostfood.png';

test('renders the appropriate content for each section', () => {
  const design = renderSectionHeader('design', defaultIcon);
  const music = renderSectionHeader('music', defaultIcon);
  for (const header of [design, music]) {
    assert.match(header, /ghostfood\.uk/);
    assert.match(header, /src="\.\.\/img\/icon-ghostfood\.png"/);
  }
  assert.match(design, /\/<\/span>Design/);
  assert.match(design, /mannionsteve121 @ protonmail\.com/);
  assert.doesNotMatch(design, /id="nav-inner"/);
  assert.match(music, /\/<\/span>Music/);
  assert.match(music, /id="nav-inner"/);
  assert.match(music, /href="ukcharthits\/"/);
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

test('renders a nested Music header without the menu', () => {
  const options = { imagePrefix: '../../img/', includeDetails: false };
  const header = renderSectionHeader('music', 'icon-ghostfood-music.png', options);
  assert.match(header, /src="\.\.\/\.\.\/img\/icon-ghostfood-music\.png"/);
  assert.match(header, /\/<\/span><a href="\/music">Music<\/a>/);
  assert.doesNotMatch(header, /id="nav-inner"|id="show-menu"|id="menu"/);
  const html = `before\n${headerStart}\nold\n${headerEnd}\nafter`;
  const result = replaceSectionHeader(html, 'music', 'icon-ghostfood-music.png', options);
  assert.equal(result, `before\n${header}\nafter`);
  assert.equal(replaceSectionHeader(result, 'music', 'icon-ghostfood-music.png', options), result);
  for (const pagePath of ['/music/videos', '/music/videos/', '/music/videos/index.html', '/music/playlists', '/music/playlists/', '/music/playlists/index.html']) {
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
