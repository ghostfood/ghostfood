import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { availableSectionIcons, headerPages, replaceSectionHeader, resolveSectionIcon } from './section-header.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sections = [...new Set([...headerPages.map(({ path }) => path), 'music/faves/artists', 'music/playlists', 'ultramix'])];
const sourcePages = new Map(
  await Promise.all(sections.map(async (section) => [
    section,
    await readFile(path.join(root, 'public', section, 'index.html')),
  ])),
);
const icons = await availableSectionIcons();
for (const { path: pagePath, section, imagePrefix, includeDetails } of headerPages) {
  const source = sourcePages.get(pagePath).toString();
  if (replaceSectionHeader(source, section, resolveSectionIcon(section, icons), { imagePrefix, includeDetails }) !== source) {
    throw new Error(`Shared ${pagePath} header is out of date; run npm run generate:section-headers`);
  }
}

async function checkRoutes(origin, retryUntil) {
  for (const section of sections) {
    for (const suffix of ['', '/', '/index.html']) {
      const url = `${origin}/${section}${suffix}`;
      let response;
      while (true) {
        try {
          response = await fetch(url, { signal: AbortSignal.timeout(5000) });
          break;
        } catch (error) {
          if (error.cause?.code !== 'ECONNREFUSED' || Date.now() >= retryUntil) {
            throw new Error(`Could not load ${url}: ${error.message}`, { cause: error });
          }
          await delay(100);
        }
      }
      if (response.status !== 200 || new URL(response.url).origin !== origin) {
        throw new Error(`${url} returned ${response.status} at ${response.url}`);
      }
      const content = Buffer.from(await response.arrayBuffer());
      if (!content.equals(sourcePages.get(section))) {
        throw new Error(`${url} does not match public/${section}/index.html`);
      }
      console.log(`OK ${url}`);
    }
  }
}

async function availablePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function checkBuild() {
  for (const section of sections) {
    const built = await readFile(path.join(root, 'dist', section, 'index.html'));
    if (!built.equals(sourcePages.get(section))) {
      throw new Error(`dist/${section}/index.html does not match the source page`);
    }
    for (const section of ['design', 'music']) {
      const icon = resolveSectionIcon(section, icons);
      const sourceIcon = await readFile(path.join(root, 'public', 'img', icon));
      const builtIcon = await readFile(path.join(root, 'dist', 'img', icon));
      if (!builtIcon.equals(sourceIcon)) {
        throw new Error(`Built ${section} header icon does not match ${icon}`);
      }
    }
  }

  const logoPath = '/img/icon-ghostfood.png';
  const pages = [
    ['home', await readFile(path.join(root, 'dist', 'index.html'), 'utf8'), ['/', '/index.html']],
    ...['music', 'design'].map((section) => [
      section, sourcePages.get(section).toString(), [`/${section}`, `/${section}/`, `/${section}/index.html`],
    ]),
  ];
  for (const [section, html, pagePaths] of pages) {
    const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/i)?.[0];
    const sources = [...(footer ?? '').matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)]
      .map((match) => match[1]);
    const logoSource = sources.find((src) => src.endsWith('icon-ghostfood.png'));
    if (!logoSource || logoSource.startsWith('/') ||
        pagePaths.some((pagePath) => new URL(logoSource, `https://example.test${pagePath}`).pathname !== logoPath)) {
      throw new Error(`${section} footer does not reference the shared logo with a valid relative path`);
    }
  }
  const logo = await readFile(path.join(root, 'public', logoPath.slice(1)));
  const builtLogo = await readFile(path.join(root, 'dist', logoPath.slice(1)));
  if (!builtLogo.equals(logo)) {
    throw new Error(`Built footer logo does not match ${logoPath}`);
  }
  console.log(`OK built section pages and shared footer logo ${logoPath}`);
}

async function checkPreview() {
  const port = await availablePort();
  const preview = spawn(process.execPath, [
    path.join(root, 'node_modules', 'astro', 'bin', 'astro.mjs'),
    'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort',
  ], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  preview.stdout.on('data', (data) => { output += data; });
  preview.stderr.on('data', (data) => { output += data; });
  const exited = new Promise((resolve) => preview.once('exit', resolve));
  try {
    await checkRoutes(`http://127.0.0.1:${port}`, Date.now() + 15000);
    const logoPath = '/img/icon-ghostfood.png';
    const response = await fetch(`http://127.0.0.1:${port}${logoPath}`);
    const logo = await readFile(path.join(root, 'public', logoPath.slice(1)));
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/png') ||
        !Buffer.from(await response.arrayBuffer()).equals(logo)) {
      throw new Error(`Shared footer logo could not be loaded from ${logoPath}`);
    }
    console.log(`OK shared footer logo ${logoPath}`);
    if (preview.exitCode !== null) {
      throw new Error(`Astro preview exited unexpectedly:\n${output}`);
    }
  } finally {
    if (preview.exitCode === null && preview.signalCode === null) preview.kill();
    await exited;
  }
}

try {
  if (process.argv.length > 3) {
    throw new Error('Usage: npm run check:routes -- [https://your-site.example]');
  }
  if (process.argv[2] === '--build-only') {
    await checkBuild();
  } else if (process.argv[2]) {
    const url = new URL(process.argv[2]);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.pathname !== '/' || url.search || url.hash) {
      throw new Error('Provide an HTTP(S) site origin without credentials, path, query or fragment');
    }
    await checkRoutes(url.origin, 0);
  } else {
    await checkBuild();
    await checkPreview();
  }
} catch (error) {
  console.error(`Section page check failed: ${error.message}`);
  process.exitCode = 1;
}
