import { readdir } from 'node:fs/promises';

export const headerStart = '<!-- Shared section header: start -->';
export const headerEnd = '<!-- Shared section header: end -->';

const defaultIcon = 'icon-ghostfood.png';
const sectionIcons = {
  design: 'icon-ghostfood-design.png',
  music: 'icon-ghostfood-music.png',
  statjam: 'icon-ghostfood-statjam.png',
};

export async function availableSectionIcons() {
  const entries = await readdir(new URL('../public/img/', import.meta.url), { withFileTypes: true });
  const names = new Set(entries.filter((entry) => entry.isFile()).map((entry) => entry.name));
  if (!names.has(defaultIcon)) throw new Error(`Missing shared header icon: ${defaultIcon}`);
  return names;
}

export function resolveSectionIcon(section, availableIcons) {
  if (!Object.hasOwn(sectionIcons, section)) {
    throw new Error(`Unknown section for header icon: ${section}`);
  }
  const icon = sectionIcons[section];
  return availableIcons.has(icon) ? icon : defaultIcon;
}

const sectionContent = {
  design: {
    title: 'Design',
    details: `  <div class="text-left-then-right">
      <div class="small text-muted">mannionsteve121 @ protonmail.com</div>
  </div>`,
  },
  music: {
    title: 'Music',
    details: `  <div id="nav-inner" class="d-flex align-items-end text-end p-0">
    <label for="show-menu" class="show-menu ms-auto me-0"></label>
    <input type="checkbox" id="show-menu" role="button">
    <ul id="menu">
      <!-- <li><a href="#videos">Videos</a></li> -->
      <li><a href="#favourites">FAVOURITES</a></li>
      <li><a href="ukcharthits/">UK Chart hits</a></li>
      <li><a href="/ultramix">Ultramix</a></li>
      <li><a href="/music/tracks/">Tracks</a></li>
      <li><a href="#more">More</a></li>
    </ul>
  </div>`,
  },
};

const musicSubpageMenu = `  <nav id="nav-inner" class="music-subpage-menu d-flex align-items-end text-end p-0" aria-label="Music sections">
    <label for="show-menu" class="show-menu ms-auto me-0"></label>
    <input type="checkbox" id="show-menu" aria-label="Show music menu">
    <ul id="menu">
      <li><a href="/music/artists/">Artists</a></li>
      <li><a href="/music/faves/">Faves</a></li>
      <li><a href="/music/tracks/">Tracks</a></li>
      <li><a href="/music/ukcharthits/">UK Chart hits</a></li>
      <li><a href="/ultramix">Ultramix</a></li>
      <li><a href="/music/videos/">Videos</a></li>
    </ul>
  </nav>`;

export const headerPages = [
  { path: 'design', section: 'design', imagePrefix: '../img/', includeDetails: true },
  { path: 'music', section: 'music', imagePrefix: '../img/', includeDetails: true },
  { path: 'ultramix', section: 'music', imagePrefix: '../img/', includeDetails: false },
  { path: 'music/videos', section: 'music', imagePrefix: '../../img/', includeDetails: false },
  { path: 'music/tracks', section: 'music', imagePrefix: '../../img/', includeDetails: false },
  { path: 'music/artists', section: 'music', imagePrefix: '../../img/', includeDetails: false },
  { path: 'music/ukcharthits', section: 'music', imagePrefix: '../../img/', includeDetails: false },
  { path: 'music/faves', section: 'music', imagePrefix: '../../img/', includeDetails: false },
  ...['70s', '80s', '90s', '00s', '10s', '20s'].map((page) => ({
    path: `music/faves/${page}`, section: 'music', imagePrefix: '../../../img/', includeDetails: false,
  })),
];

export function renderSectionHeader(section, icon, { imagePrefix = '../img/', includeDetails = true } = {}) {
  if (!Object.hasOwn(sectionContent, section)) {
    throw new Error(`Unknown section for shared header: ${section}`);
  }
  if (icon !== defaultIcon && icon !== sectionIcons[section]) {
    throw new Error(`Invalid header icon for ${section}: ${icon}`);
  }
  const { title, details } = sectionContent[section];
  const sectionTitle = section === 'music' && !includeDetails ? `<a href="/music">${title}</a>` : title;
  const headerDetails = section === 'music' && !includeDetails ? musicSubpageMenu : includeDetails ? details : '';
  return `${headerStart}
<div class="col header-details">
  <div class="text-uppercase d-flex align-items-center">
    <a href="/index.html" class="header-home-link text-dark fw-bold d-flex align-items-center"><span class="ghostfood-icon me-1"><img src="${imagePrefix}${icon}" alt=""></span><span>ghostfood.uk</span></a><span class="text-muted"><span class="mx-1">/</span>${sectionTitle}</span>
  </div>
${headerDetails ? `${headerDetails}\n` : ''}</div>
${headerEnd}`;
}

export function replaceSectionHeader(html, section, icon, options) {
  const start = html.indexOf(headerStart);
  const end = html.indexOf(headerEnd);
  if (start === -1 || end < start || html.indexOf(headerStart, start + 1) !== -1 ||
      html.indexOf(headerEnd, end + 1) !== -1) {
    throw new Error(`Expected exactly one shared section header in ${section}`);
  }
  return html.slice(0, start) + renderSectionHeader(section, icon, options) + html.slice(end + headerEnd.length);
}
