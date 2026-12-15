#!/usr/bin/env python3
"""Assemble a self-contained Mimo page using only the Python standard library."""

import argparse
import base64
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TOKEN = re.compile(r"\{\{(text|base64|json|scripts|image):([A-Za-z0-9_./-]+)\}\}")


def source(name):
    path = (ROOT / name).resolve()
    if not any((ROOT / folder) in path.parents for folder in ("src", "assets", "vendor")):
        raise ValueError(f"Invalid source path: {name}")
    return path


def render(name, mode="text", stack=()):
    path = source(name)
    if path in stack:
        raise ValueError(f"Circular reference to {name}")
    if mode == "image":
        # Lossless WebP is optional. An edited PNG must never use a stale copy.
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()[:16]
        webp = path.with_suffix(f".{digest}.webp")
        if webp.is_file():
            data = webp.read_bytes()
            mime = "image/webp"
        else:
            mime = "image/png"
        return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")
    if mode == "base64":
        return base64.b64encode(path.read_bytes()).decode("ascii")
    text = path.read_text(encoding="utf-8")
    if mode == "scripts":
        # One browser script preserves shared bindings and initialization order.
        return "".join(
            render(line.strip(), "text", stack + (path,))
            for line in text.splitlines() if line.strip() and not line.startswith("#")
        )
    if mode == "json":
        text = json.dumps(json.loads(text), ensure_ascii=False, allow_nan=False)
    return TOKEN.sub(lambda m: render(m[2], m[1], stack + (path,)), text)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare with the existing output without writing it")
    parser.add_argument("-o", "--output", type=Path, default=ROOT / "index.html")
    args = parser.parse_args()
    html = render("src/index.html").encode("utf-8")
    if args.check:
        if not args.output.is_file() or args.output.read_bytes() != html:
            parser.error("Missing or outdated output file. Run python3 build.py first.")
        print(f"Verified {args.output.name} ({len(html):,} bytes)")
    else:
        args.output.write_bytes(html)
        print(f"Built {args.output.name} ({len(html):,} bytes)")


if __name__ == "__main__":
    main()
