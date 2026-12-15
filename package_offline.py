#!/usr/bin/env python3
"""Create a self-contained Mimo demo ZIP directly from the current sources."""

import argparse
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from build import ROOT, render

GUIDE = """Mimo Motion Studio

1. ZIP をすべて展開します。
2. 展開した index.html を PC の Chrome または Edge で開きます。
3. 「モーション」で「アオイ」を選び、「アオイの挨拶」を押すと音声つきで再生します。
   デモにはインターネット接続、Python、カメラ、マイクは不要です。

カメラやマイクを使う場合は、展開先のフォルダーで次のコマンドを実行し、
同じ PC で http://localhost:8000 を開いてください。終了は Ctrl+C です。
Windows: py -3 -m http.server 8000 --bind 127.0.0.1
macOS / Linux: python3 -m http.server 8000 --bind 127.0.0.1

素材の出典と利用条件は THIRD_PARTY_NOTICES.md と notices フォルダーにあります。
"""

# Keep this list explicit: never ship a working directory, logs, or local imports.
CREDITS = (
    "THIRD_PARTY_NOTICES.md",
    "notices/Apache-2.0.txt",
    "notices/CC-BY-3.0.txt",
    "notices/face-api-MIT.txt",
    "notices/voice.md",
)


def package(output):
    # Build from source even if a stale index.html is present.
    entries = {"index.html": render("src/index.html").encode("utf-8"),
               "START.txt": GUIDE.encode("utf-8-sig")}
    for name in CREDITS:
        entries[name] = (ROOT / name).read_bytes()
        if not entries[name].strip():
            raise ValueError(f"Empty credit file: {name}")
    output.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=output.parent, delete=False) as tmp:
        path = Path(tmp.name)
    try:
        with ZipFile(path, "w") as archive:
            for name, data in entries.items():
                entry = ZipInfo(name)  # Fixed timestamp; no local path/mtime.
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
        with ZipFile(path) as archive:
            if archive.namelist() != list(entries):
                raise ValueError("Unexpected archive contents")
            for name, data in entries.items():
                if archive.read(name) != data:
                    raise ValueError(f"Verification failed: {name}")
        os.replace(path, output)
    finally:
        path.unlink(missing_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("-o", "--output", type=Path, default=ROOT / "dist/mimo-offline.zip")
    target = parser.parse_args().output
    if target.suffix.lower() != ".zip":
        parser.error("Output name must end with .zip")
    package(target)
    print(f"Verified {target.name} ({target.stat().st_size:,} bytes)")
