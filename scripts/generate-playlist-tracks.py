#!/usr/bin/env python3
import csv
import json
import re
import sys
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "public/music/playlists"
ARCHIVE = ROOT / "playlists_archive"
OUTPUT = ROOT / "array-playlist-tracks.json"
HEADERS = [
    "Track URI", "ISRC", "Track Name", "Album Name", "Artist Name(s)",
    "Release Date", "Duration (ms)", "Popularity", "Explicit", "Added By",
    "Added At", "Genres", "Record Label", "Danceability", "Energy", "Key",
    "Loudness", "Mode", "Speechiness", "Acousticness", "Instrumentalness",
    "Liveness", "Valence", "Tempo", "Time Signature",
]


def repair_record_label(line):
    parts = line.rstrip("\r\n").rsplit(",", 12)
    if len(parts) != 13:
        raise ValueError("cannot separate audio features from record label")
    prefix, features = parts[0], parts[1:]
    if any(value and not re.fullmatch(r"-?\d+(?:\.\d+)?", value) for value in features):
        raise ValueError("invalid audio features in malformed record")

    index = 0
    fields = []
    for _ in range(12):
        start = index
        if prefix[index:index + 1] == '"':
            index += 1
            while index < len(prefix):
                if prefix[index] == '"':
                    if prefix[index + 1:index + 2] == '"':
                        index += 2
                        continue
                    index += 1
                    break
                index += 1
        else:
            while index < len(prefix) and prefix[index] != ",":
                index += 1
        if index >= len(prefix) or prefix[index] != ",":
            raise ValueError("malformed field before record label")
        fields.append(prefix[start:index])
        index += 1
    label = prefix[index:]
    if len(label) < 2 or not (label.startswith('"') and label.endswith('"')):
        raise ValueError("malformed record label is not quoted")
    values = next(csv.reader([",".join(fields)], strict=True))
    values.append(label[1:-1].replace('""', '"'))
    return values + features


def read_records(path):
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.reader(file, strict=True)
        if next(reader, None) != HEADERS:
            raise ValueError("unexpected CSV headers")
        for line_number, line in enumerate(file, 2):
            try:
                row = next(csv.reader([line], strict=True))
            except csv.Error:
                row = repair_record_label(line)
            if len(row) == 13:
                row.extend([""] * 12)
            if len(row) != len(HEADERS):
                raise ValueError(f"line {line_number}: expected 13 or 25 fields, got {len(row)}")
            yield dict(zip(HEADERS, row))


def decimal_value(value, name):
    if not value:
        return None
    try:
        number = Decimal(value)
    except InvalidOperation as error:
        raise ValueError(f"invalid {name}: {value!r}") from error
    if not number.is_finite():
        raise ValueError(f"invalid {name}: {value!r}")
    return number


def convert(record, title, position):
    duration = decimal_value(record["Duration (ms)"], "duration")
    if duration is not None and duration < 0:
        raise ValueError("negative duration")
    if duration is None:
        duration_text = ""
    else:
        seconds = int((duration / 1000).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
        duration_text = f"{seconds // 60:02d}:{seconds % 60:02d}"
    tempo = decimal_value(record["Tempo"], "tempo")
    rounded_tempo = "" if tempo is None else float(
        (tempo * 2).quantize(Decimal("1"), rounding=ROUND_HALF_UP) / 2
    )
    decimal_value(record["Loudness"], "loudness")
    added_at = record["Added At"]
    if added_at:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", added_at):
            raise ValueError(f"invalid Added At timestamp: {added_at!r}")
        added_at = added_at[:10] + " " + added_at[10:16]
    return [
        record["Track URI"], title, position, record["Artist Name(s)"], record["Track Name"],
        duration_text, record["Album Name"], record["Record Label"], record["Release Date"],
        record["Popularity"], added_at, record["Genres"].replace(",", "; "), record["Loudness"],
        rounded_tempo, "",
    ]


def main():
    files = sorted(ARCHIVE.glob("*.csv"))
    if not files:
        raise ValueError(f"no CSV files found in {ARCHIVE}")
    data = []
    empty_files = []
    for path in files:
        try:
            count = 0
            for count, record in enumerate(read_records(path), 1):
                data.append(convert(record, path.stem.replace("_", " "), count))
            if not count:
                empty_files.append(path.name)
        except (csv.Error, UnicodeError, OSError, ValueError) as error:
            raise ValueError(f"{path.name}: {error}") from error
    output = json.dumps({"data": data}, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n"
    OUTPUT.write_text(output, encoding="utf-8")
    print(f"Wrote {len(data)} tracks from {len(files)} CSV files to {OUTPUT}.")
    for name in empty_files:
        print(f"No tracks in {name}.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        print(f"Playlist import failed: {error}", file=sys.stderr)
        sys.exit(1)
