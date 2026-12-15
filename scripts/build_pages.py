"""Copy the dependency-free web root and add deployment-specific metadata."""
from argparse import ArgumentParser
from html import escape
from pathlib import Path
from shutil import copy2, copytree
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
FILES = ("index.html", "style.css", "manifest.webmanifest", "sw.js")
DIRECTORIES = ("assets", "src")


def build(destination, base_url="", revision=""):
    destination.mkdir(parents=True, exist_ok=True)
    for name in FILES:
        copy2(ROOT / name, destination / name)
    for name in DIRECTORIES:
        copytree(ROOT / name, destination / name, dirs_exist_ok=True)
    if base_url:
        url = urlsplit(base_url)
        if url.scheme != "https" or not url.netloc or url.query or url.fragment:
            raise ValueError("The GitHub Pages base URL must use HTTPS and have no query or fragment.")
        base = escape(base_url.rstrip("/") + "/", quote=True)
        index = destination / "index.html"
        html = index.read_text(encoding="utf-8").replace(
            'content="./assets/social.png"', f'content="{base}assets/social.png"'
        ).replace(
            '<meta property="og:type"', f'<meta property="og:url" content="{base}">\n  <meta property="og:type"'
        )
        index.write_text(html, encoding="utf-8")
    if revision:
        if not revision.isascii() or not revision.isalnum():
            raise ValueError("The revision must be an ASCII commit identifier.")
        worker = destination / "sw.js"
        js = worker.read_text(encoding="utf-8").replace(
            "const CACHE_VERSION = '1.0.0';", f"const CACHE_VERSION = '1.0.0-{revision}';"
        )
        worker.write_text(js, encoding="utf-8")
    (destination / ".nojekyll").touch()


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--base-url", default="")
    parser.add_argument("--revision", default="")
    args = parser.parse_args()
    build(args.destination, args.base_url, args.revision)
