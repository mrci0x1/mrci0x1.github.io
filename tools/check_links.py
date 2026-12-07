#!/usr/bin/env python3
"""Check that every local link and asset in the built site resolves."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

SITE = Path(__file__).resolve().parent.parent / "_site"


class Collector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for name in ("href", "src"):
            value = attrs.get(name)
            if value:
                self.urls.append(value)


def resolve(base: Path, url: str) -> Path | None:
    parts = urlsplit(url)
    path = unquote(parts.path)
    if not path or path.startswith("//"):
        return None
    if path.startswith("/"):
        target = SITE / path.lstrip("/")
    else:
        target = (base.parent / path).resolve()
    if target.is_dir():
        target = target / "index.html"
    return target


broken = []
count = 0
for page in SITE.rglob("*.html"):
    parser = Collector()
    parser.feed(page.read_text(encoding="utf-8", errors="replace"))
    for url in parser.urls:
        if url.startswith(("#", "mailto:", "tel:", "data:", "javascript:")):
            continue
        parts = urlsplit(url)
        if parts.scheme or parts.netloc:
            continue
        target = resolve(page, url)
        if target is None:
            continue
        count += 1
        if not target.exists():
            broken.append((page.relative_to(SITE), url))

print(f"checked {count} local links in {len(list(SITE.rglob('*.html')))} pages")
if broken:
    print(f"BROKEN ({len(broken)}):")
    for page, url in broken[:80]:
        print(f"  {page}: {url}")
    raise SystemExit(1)
print("all local links resolve")
