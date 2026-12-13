## Hi there 👋

## Production builds and routing

Use Node.js 22.12.0 or newer and install the locked dependencies with `npm ci`.
Run `npm run build` before deploying. Its post-build check verifies that the
music, music videos, music playlists, design and ultramix pages in `dist` match their public source files and
that the shared footer logo is present. It does not start an HTTP server.
Run `npm run check:routes` separately to check section URLs and the logo using
Astro's production preview. A mismatch or failed request makes that check fail.

After deploying, check the actual host too:

```sh
npm run check:routes -- https://ghostfood.uk
```

This checks `/music`, `/music/videos`, `/music/tracks`, `/design` and `/ultramix`, with and without trailing
slashes and with `/index.html`, against the local source files. Run it from
the same revision that was deployed: undeployed edits will cause a mismatch.
It follows HTTP redirects but does not execute JavaScript or test PHP. Check
the pages in a browser as well, including assets and interactive features.
If the host deploys a previously built artifact rather than running
`npm run build`, make sure this check runs in the build pipeline before upload.

## Design and Music headers

The shared header markup and section-specific content are defined in
`scripts/section-header.mjs`. Edit that module rather than the generated
header between the markers in the section pages. The header is
regenerated in the Design, Music, Videos, Tracks, Favourites and UK Chart Hits static pages
by `npm run dev` and `npm run build`; run
`npm run generate:section-headers` to update them without starting either.
The generated HTML also works when the pages are opened directly from disk.
The Music subpages use the Music icon and linked title, with a menu for
Artists, Faves, Tracks and Videos.
Music headers use `public/css/music-section-header.css`.
The Design and Music headers use `public/img/icon-ghostfood-design.png` and
`public/img/icon-ghostfood-music.png` respectively when those files exist;
until then they use `public/img/icon-ghostfood.png`. Add the PNG files and
regenerate the headers to switch icons. `icon-ghostfood-statjam.png` is
reserved for a future Statjam header; the current Statjam pages do not use
this module.

The shared skull icon uses a `.ghostfood-icon` wrapper and
`public/css/ghostfood-icon.css` for its hover and keyboard-focus eye effect.
Adjust the two pseudo-element positions in that stylesheet to align the eyes.
The effect remains visible without blinking when reduced motion is requested.

The decade pages' Favourites decade by decade cards are generated from
`scripts/favourites-navigation.mjs` during dev and build. Run
`npm run generate:favourites-navigation` to update them separately.

## Homepage cards

Homepage page styles, including slide backgrounds, are in the homepage-scoped
section of `public/css/ghostfood.css`. Card component styles remain in
`src/components/PromoCards.astro`.

The Home, Statjam, Design, Music and Ultramix sections each have six card
slots. To add images, edit the matching
`cardImages` array near the top of `src/pages/index.astro`, for example:

```js
music: [
  { src: '/img/music/example.jpg', alt: 'Description of the image' },
],
```

Images fill the slots in order; use `null` to leave a slot empty before a later
image. Unused slots remain empty. Files in `public` are referenced from the
site root without `public` in the URL.
The first three slots form the top row and the last three the bottom row.
Each column shows one slot at a time: columns 1 and 3 switch from top to
bottom, while column 2 switches from bottom to top when the grid enters view.
With reduced motion enabled, the final slots are shown immediately.
The card grids are hidden when the viewport is narrower than 900px.
On each slide, cards 1, 3 and 5 have coloured backgrounds set in
`src/components/PromoCards.astro`.

## Back-to-top arrow

The shared arrow styles are in `public/css/back-to-top.css`, imported by the
site's main stylesheets. `public/js/functions-general.js` controls its visibility
and scrolling. Pages that use it need an element with `id="top"` and the
`nav-arrow top` classes, plus the shared script.

The homepage and music pages also share footer styling from
`public/css/footer.css`, imported by their main stylesheets.

## Playlist data

After adding or renaming CSV files in `public/music/playlists/playlists_archive/`,
regenerate the playlist table's data from the project root:

```sh
python3 scripts/generate-playlist-tracks.py
```

This replaces `public/music/playlists/array-playlist-tracks.json` with data from
all CSV files in the archive. The CSV files are not changed.

To prepare a MySQL import, run `python3 scripts/export-playlist-mysql.py`.
It creates a JSON copy, a SQL dump and a compressed SQL dump in the ignored
`playlist-import/` folder outside `public/`. Import into the intended database
when it does not already contain a `playlist_tracks` table; the dump does not
drop an existing table. The script refuses to overwrite existing export files.

The former `/music/playlists/` page redirects to `/music/tracks/`.
The tracks section at `/music/tracks/` has a playlist details tab and a tracks
playlisted tab. The latter's data and background manifest remain in
`public/music/playlists/`.

The deployed playlist table uses `public/music/tracks/tracks.php` with PHP 8.3
and PDO MySQL. Create `playlist-db.php` on Hostinger three directories above
`tracks.php` (for example, beside `public_html`, not inside it). This file is
private server configuration: do not place it in the repository or a publicly
served directory. Use a database user with only SELECT access to
`playlist_tracks`. The imported table must match the SQL export script's schema.

```php
<?php
return [
    'host' => 'your-database-host',
    'database' => 'your-database-name',
    'user' => 'your-read-only-database-user',
    'password' => 'your-database-password',
    // 'port' => 3306, // optional
];
```

The private configuration file may retrieve its values from PHP environment
variables. After deploying, check the page and the server's private PHP error
log; the public endpoint intentionally does not expose database errors or
credentials.

On `localhost`, `127.0.0.1`, or `::1`, the page continues to load the JSON
for Astro preview; the static Astro server cannot execute PHP. Other hostnames
use the PHP endpoint, with errors shown on the page rather than falling back to
the large JSON file. The endpoint accepts page sizes up to 100 and applies
search and ordering in MySQL. Searches use case-insensitive database collation
and substring matching; they can require a scan and should be monitored on the
hosting plan. Server-side ordering follows MySQL's collation.

The playlist page's background-image list is regenerated from `face-*.jpg`
files in `public/img/music/faces/` when running `npm run dev` or `npm run build`.
To refresh it without restarting the development server, run
`node scripts/generate-face-images.mjs`.

<!--
**ghostfood/ghostfood** is a ✨ _special_ ✨ repository because its `README.md` (this file) appears on your GitHub profile.

Here are some ideas to get you started:

- 🔭 I’m currently working on ...
- 🌱 I’m currently learning ...
- 👯 I’m looking to collaborate on ...
- 🤔 I’m looking for help with ...
- 💬 Ask me about ...
- 📫 How to reach me: ...
- 😄 Pronouns: ...
- ⚡ Fun fact: ...
-->
