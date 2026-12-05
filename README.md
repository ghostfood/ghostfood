## Hi there 👋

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

The deployed playlist table uses `public/music/playlists/tracks.php` with PHP 8.3
and PDO MySQL. Configure the PHP process environment privately on the host:
`PLAYLIST_DB_HOST`, `PLAYLIST_DB_NAME`, `PLAYLIST_DB_USER`, and
`PLAYLIST_DB_PASSWORD`; `PLAYLIST_DB_PORT` is optional and defaults to 3306.
Use a database user with only SELECT access to `playlist_tracks`. Never commit
credentials or expose them in a public file. Make sure Hostinger passes these
environment variables to PHP, and deploy the PHP file as part of the site.
The imported table must match the schema produced by the SQL export script.

If PHP cannot read the environment variables, create `playlist-db.php` on
Hostinger in the directory immediately above PHP's document root (for example,
beside `public_html`, not inside it). This file is private server configuration:
do not place it in the repository or a publicly served directory.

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

Environment variables take precedence when all four required values are set.
After deploying, check the page and the server's private PHP error log; the
public endpoint intentionally does not expose database errors or credentials.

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
