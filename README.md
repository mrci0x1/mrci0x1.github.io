# mrci0x1 — security research journal

A white, black and red editorial-style Jekyll site for security write-ups and
notes. The visual language is built around a canvas-rendered steel backdoor
with red light spilling through the gap, serif display type, monospaced
metadata, and technical cover art generated as SVG. The hero is a still scene:
the door only moves when a visitor presses and holds it, swinging further
inward, then easing shut on release. Red is used sparingly as the accent
across navigation, cards, and article details.

## Local development

Ruby 3.3+ and Bundler are required.

```bash
bundle install
bundle exec jekyll serve
```

The site is served at `http://127.0.0.1:4000/`.

Production build:

```bash
JEKYLL_ENV=production bundle exec jekyll build
```

## Writing a post

Add a Markdown file to `_posts` named `YYYY-MM-DD-slug.md`. Front matter:

```yaml
---
title: "Post title"
date: 2026-06-13
categories: [HTB]
tags: [Linux, CVE]
description: "One-line summary used on the article page and in previews."
cover_title: "SHORT TITLE"
cover_category: "HACK THE BOX"
cover: "/assets/img/covers/example.svg"
toc: true
---
```

`cover_title` and `cover_category` are overlaid on the card art in HTML, so
they stay crisp and selectable. The `cover` file itself is background art only
and can be generated with `tools/generate_covers.py` after editing its theme
list.

The first entry in `categories` decides which group a post appears in on the
home page. Only the newest post of each group is featured there; the group
heading and its collection card link to the full category page. To add a new
primary category, add it to `category_order` in `_config.yml` and give it a
display name in `_data/labels.yml`.

## Structure

```text
_includes/       head, header, footer, article card, icons
_layouts/        default, home, post, page, archives, categories, tags
_tabs/           archives, categories, certifications, tags
assets/css/      site.css (all styling)
assets/js/       backdoor.js (static hero scene + push interaction), site.js (TOC, copy, contact)
assets/fonts/    Newsreader, DM Sans, IBM Plex Mono, Noto Sans Arabic, Anton
assets/img/      covers and favicon
tools/           cover and metadata generators
```

## Checking the build

```bash
python tools/check_links.py
```

This walks `_site`, verifies every local link and asset resolves, and exits
non-zero when something is broken.

## Credits

- Site content and identity: [Mohamed Mahmoud](https://mrci0x1.github.io)
- Visual direction inspired by [x6vrn.github.io](https://x6vrn.github.io)
- Fonts: Newsreader, DM Sans, IBM Plex Mono, Noto Sans Arabic and Anton via
  Google Fonts, licensed under the SIL Open Font License (see
  `assets/fonts/*-OFL.txt`).
