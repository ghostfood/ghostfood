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
