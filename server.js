import "dotenv/config";
import express from "express";
import mysql from "mysql2/promise";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = Number(process.env.PORT || 3000);

const pool = mysql.createPool({
  host: process.env.PLAYLIST_DB_HOST,
  port: Number(process.env.PLAYLIST_DB_PORT || 3306),
  user: process.env.PLAYLIST_DB_USER,
  password: process.env.PLAYLIST_DB_PASSWORD,
  database: process.env.PLAYLIST_DB_NAME,
  waitForConnections: true,
  connectionLimit: 5,
  charset: "utf8mb4"
});

const columns = [
  "Track URI",
  "Playlist title",
  "Order in list",
  "Artist",
  "Title",
  "Duration",
  "Parent release",
  "Record label",
  "Release date",
  "Popularity",
  "Added to playlist",
  "Genres (from Spotify)",
  "Loudness",
  "Tempo",
  "Notes"
];

const responseKeys = [
  "track_uri",
  "playlist_title",
  "playlist_order",
  "artist",
  "title",
  "duration",
  "parent_release",
  "record_label",
  "release_date",
  "popularity",
  "added_at",
  "genres",
  "loudness",
  "tempo",
  "notes"
];

const searchableColumns = [
  "Track URI",
  "Playlist title",
  "Artist",
  "Title",
  "Parent release",
  "Record label",
  "Genres (from Spotify)",
  "Notes"
];

const selectSql = columns
  .map((column, index) => `\`${column}\` AS \`${responseKeys[index]}\``)
  .join(",\n  ");

function intParam(value, fallback, min, max) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(Math.max(number, min), max);
}

async function handlePlaylistRequest(req, res) {
  try {
    const draw = intParam(req.query.draw, 0, 0, 2147483647);
    const start = intParam(req.query.start, 0, 0, 2147483647);
    const length = intParam(req.query.length, 50, 1, 100);
    const search = String(req.query["search[value]"] || "").trim();
    const orderIndex = intParam(req.query["order[0][column]"], 2, 0, columns.length - 1);
    const orderDirection = req.query["order[0][dir]"] === "desc" ? "DESC" : "ASC";
    const whereParts = [];
    const params = [];

    if (search) {
      whereParts.push(`(${searchableColumns.map(column => `\`${column}\` LIKE ?`).join(" OR ")})`);
      params.push(...searchableColumns.map(() => `%${search}%`));
    }

    const whereSql = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";
    const orderSql = `\`${columns[orderIndex]}\` ${orderDirection}`;

    const [[totalRows], [filteredRows], [rows]] = await Promise.all([
      pool.query("SELECT COUNT(*) AS total FROM `playlist_tracks`"),
      pool.query(`SELECT COUNT(*) AS total FROM \`playlist_tracks\` ${whereSql}`, params),
      pool.query(
        `SELECT ${selectSql}
         FROM \`playlist_tracks\`
         ${whereSql}
         ORDER BY ${orderSql}
         LIMIT ? OFFSET ?`,
        [...params, length, start]
      )
    ]);

    res.json({
      draw,
      recordsTotal: Number(totalRows[0].total),
      recordsFiltered: Number(filteredRows[0].total),
      data: rows
    });
  } catch (error) {
    console.error("Playlist database request failed:", error);
    res.status(500).json({ error: "Unable to load playlist tracks" });
  }
}

// The existing DataTables page requests this path. No page change is required.
app.get("/music/playlists/tracks.php", handlePlaylistRequest);
app.get("/api/playlists", handlePlaylistRequest);

// Serve the Astro build, including the existing public/music/playlists page.
app.use(express.static(path.join(__dirname, "dist")));

app.listen(port, "0.0.0.0", () => {
  console.log(`ghostfood.uk listening on port ${port}`);
});
