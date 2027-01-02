import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

test('UK Chart Hits page and card use the shared random face backgrounds', async () => {
  const home = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const chart = await readFile(new URL('../public/music/ukcharthits/index.html', import.meta.url), 'utf8');
  const script = await readFile(new URL('../public/js/uk-chart-hits-background.js', import.meta.url), 'utf8');
  assert.match(home, /<a href="\/music\/ukcharthits\/"[^>]*>\s*<div id="uk-chart-hits-card-background" class="box-pictorial-bg bg-music-0000">/);
  assert.match(home, /<script src="\.\.\/js\/uk-chart-hits-background\.js"><\/script>/);
  assert.match(chart, /<body id="background5219"/);
  assert.match(chart, /<script src="\.\.\/\.\.\/js\/uk-chart-hits-background\.js"><\/script>/);

  const expected = ['face-elvis.jpg', 'face-shadows.jpg', 'face-jones.jpg', 'face-diana.jpg', 'face-donna.jpg', 'face-adam.jpg', 'face-madonna.jpg', 'face-weddos.jpg', 'face-celine.jpg', 'face-rihanna.jpg', 'face-glee.jpg'];
  for (const [index, image] of expected.entries()) {
    await access(new URL(`../public/img/music/faces/${image}`, import.meta.url));
    for (const base of ['https://example.com/', 'file:///site/']) {
      const background = { id: 'background5219', style: { setProperty(name, value) { this[name] = value; } } };
      const card = { id: 'uk-chart-hits-card-background', style: {} };
      const document = {
        currentScript: { src: `${base}js/uk-chart-hits-background.js` },
        querySelectorAll: selector => {
          assert.equal(selector, '#background5219, #uk-chart-hits-card-background');
          return [background, card];
        }
      };
      runInNewContext(script, { document, URL, Math: { floor: Math.floor, random: () => (index + 0.5) / expected.length } });
      assert.equal(background.style['--music-background-image'], `url("${base}img/music/faces/${image}")`);
      assert.equal(card.style.backgroundImage, `url("${base}img/music/faces/${image}")`);
    }
  }
});
