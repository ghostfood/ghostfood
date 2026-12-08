import { readFile, writeFile } from 'node:fs/promises';
import { availableSectionIcons, headerPages, replaceSectionHeader, resolveSectionIcon } from './section-header.mjs';

const icons = await availableSectionIcons();
for (const { path, section, imagePrefix, includeDetails } of headerPages) {
  const page = new URL(`../public/${path}/index.html`, import.meta.url);
  const original = await readFile(page, 'utf8');
  const icon = resolveSectionIcon(section, icons);
  const updated = replaceSectionHeader(original, section, icon, { imagePrefix, includeDetails });
  if (updated !== original) await writeFile(page, updated);
  console.log(`${path} header icon: ${icon}`);
}
console.log('Shared section headers updated.');
