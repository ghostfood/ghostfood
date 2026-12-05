import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const imageDirectory = fileURLToPath(new URL('../public/img/music/faces/', import.meta.url));
const manifestPath = fileURLToPath(new URL('../public/music/playlists/face-images.json', import.meta.url));
const images = (await readdir(imageDirectory, { withFileTypes: true }))
    .filter(entry => entry.isFile() && /^face-.*\.jpg$/i.test(entry.name))
    .map(entry => entry.name)
    .sort();

if (images.length === 0) {
    throw new Error(`No face-*.jpg images found in ${imageDirectory}`);
}

const manifest = JSON.stringify(images, null, 2) + '\n';
let existing = '';
try {
    existing = await readFile(manifestPath, 'utf8');
} catch (error) {
    if (error.code !== 'ENOENT') throw error;
}
if (existing !== manifest) {
    await writeFile(manifestPath, manifest);
}
console.log(`Playlist backgrounds: ${images.length} face images.`);
