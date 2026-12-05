#!/usr/bin/env python3
import gzip
import json
import shutil
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/music/playlists/array-playlist-tracks.json"
DESTINATION = ROOT / "playlist-import"
COLUMNS = [
    "track_uri", "playlist_title", "playlist_order", "artist", "title", "duration",
    "parent_release", "record_label", "release_date", "popularity", "added_at",
    "genres", "loudness", "tempo", "notes",
]
SCHEMA = """\
-- Import into the intended MySQL database. This creates a new playlist_tracks table.
-- It deliberately does not drop or replace an existing table.
SET NAMES utf8mb4;
CREATE TABLE `playlist_tracks` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `track_uri` TEXT NOT NULL,
  `playlist_title` VARCHAR(255) NOT NULL,
  `playlist_order` INT UNSIGNED NOT NULL,
  `artist` TEXT NOT NULL,
  `title` TEXT NOT NULL,
  `duration` VARCHAR(20) NOT NULL,
  `parent_release` TEXT NOT NULL,
  `record_label` TEXT NOT NULL,
  `release_date` VARCHAR(20) NOT NULL,
  `popularity` TINYINT UNSIGNED DEFAULT NULL,
  `added_at` VARCHAR(32) NOT NULL,
  `genres` TEXT NOT NULL,
  `loudness` DECIMAL(8,3) DEFAULT NULL,
  `tempo` DECIMAL(8,1) DEFAULT NULL,
  `notes` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `playlist_order_idx` (`playlist_title`(191), `playlist_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
"""


def sql_text(value):
    if not isinstance(value, str):
        raise ValueError(f"expected a string, got {type(value).__name__}")
    return "CONVERT(X'" + value.encode("utf-8").hex() + "' USING utf8mb4)"


def sql_number(value, name, integer=False):
    if value == "":
        return "NULL"
    if isinstance(value, bool):
        raise ValueError(f"invalid {name}: {value!r}")
    try:
        number = Decimal(str(value))
    except InvalidOperation as error:
        raise ValueError(f"invalid {name}: {value!r}") from error
    if not number.is_finite() or (integer and number != number.to_integral_value()):
        raise ValueError(f"invalid {name}: {value!r}")
    if name == "playlist_order" and not 1 <= number <= 4294967295:
        raise ValueError(f"playlist order out of range: {value!r}")
    if name == "popularity" and not 0 <= number <= 255:
        raise ValueError(f"popularity out of range: {value!r}")
    return format(number, "f")


def sql_row(row, index):
    if not isinstance(row, list) or len(row) != len(COLUMNS):
        raise ValueError(f"row {index}: expected {len(COLUMNS)} columns")
    values = []
    for column, value in zip(COLUMNS, row):
        if column in {"playlist_order", "popularity", "loudness", "tempo"}:
            if column == "playlist_order" and value == "":
                raise ValueError(f"row {index}: missing playlist order")
            values.append(sql_number(value, column, column in {"playlist_order", "popularity"}))
        else:
            values.append(sql_text(value))
    return "(" + ",".join(values) + ")"


def main():
    DESTINATION.mkdir(exist_ok=True)
    copy = DESTINATION / "array-playlist-tracks.json"
    sql = DESTINATION / "playlist-tracks.sql"
    compressed = DESTINATION / "playlist-tracks.sql.gz"
    for path in (copy, sql, compressed):
        if path.exists():
            raise FileExistsError(f"refusing to overwrite {path}")
    with SOURCE.open("r", encoding="utf-8") as file:
        document = json.load(file)
    if not isinstance(document, dict) or not isinstance(document.get("data"), list):
        raise ValueError("JSON must contain a data array")
    rows = document["data"]
    if not rows:
        raise ValueError("playlist data is empty")
    shutil.copyfile(SOURCE, copy)
    names = ",".join(f"`{column}`" for column in COLUMNS)
    with sql.open("x", encoding="utf-8", newline="\n") as file:
        file.write(SCHEMA)
        for start in range(0, len(rows), 250):
            batch = [sql_row(row, start + i + 1) for i, row in enumerate(rows[start:start + 250])]
            file.write(f"INSERT INTO `playlist_tracks` ({names}) VALUES\n")
            file.write(",\n".join(batch) + ";\n")
    with sql.open("rb") as source, compressed.open("xb") as target:
        with gzip.GzipFile(filename="", mode="wb", fileobj=target, mtime=0) as zipped:
            shutil.copyfileobj(source, zipped)
    print(f"Exported {len(rows)} rows to {sql} and {compressed}.")
    print(f"JSON copy: {copy}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(f"Playlist SQL export failed: {error}", file=sys.stderr)
        sys.exit(1)
