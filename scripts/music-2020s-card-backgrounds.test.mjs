import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('2020s Time Zones cards use the requested Big Dig images', async () => {
  const home = await readFile(new URL('../public/music/index.html', import.meta.url), 'utf8');
  const decade = await readFile(new URL('../public/music/faves/20s/index.html', import.meta.url), 'utf8');
  const group = home.match(/<div class="row pb-4" aria-label="2020s Time Zones">([\s\S]*?)<div class="row pb-4" aria-label="2010s Time Zones">/)?.[1];
  assert.ok(group);
  const urls = [...group.matchAll(/background-image:url\('([^']+)'\)/g)].map(match => match[1]);
  const artists = ['Gelli Haha', 'Khruangbin', 'Jessy Lanza'];
  assert.equal(urls.length, artists.length);
  for (const [index, artist] of artists.entries()) {
    const source = [...decade.matchAll(/<div class="box-pictorial-bg" style="background-image:url\('([^']+)'\)[^"]*">[\s\S]*?<p>Featuring music by ([^<]+)<\/p>/g)]
      .find(match => match[2] === artist);
    assert.ok(source, `image for ${artist}`);
    assert.equal(urls[index], source[1]);
  }
});
