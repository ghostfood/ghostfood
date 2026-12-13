import { readFile, writeFile } from 'node:fs/promises';
import { decades, replaceFavouritesNavigation } from './favourites-navigation.mjs';

for (const { path } of decades) {
  const page = new URL(`../public/music/faves/${path}/index.html`, import.meta.url);
  const original = await readFile(page, 'utf8');
  const updated = replaceFavouritesNavigation(original, path);
  if (updated !== original) await writeFile(page, updated);
  console.log(`Updated ${path} decade navigation`);
}
