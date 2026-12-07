#!/usr/bin/env python3
"""Add cover metadata and descriptions to the converted posts."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
POSTS = ROOT / "_posts"

META = {
    "2025-06-5-Bypass-of-Username-Policy-Breaking-the-Rules-with-a-Simple-Trick.md": {
        "description": "How a simple parsing quirk let me register a username that broke the application's own rules.",
        "cover_title": "USERNAME POLICY",
        "cover_category": "BUG HUNTING",
        "cover": "/assets/img/covers/username.svg",
    },
    "2025-07-14-Exposed-Sensitive-Logs-and-SQL-Queries-Revealing-User-Data.md": {
        "description": "Following favicon hashes and Shodan to find exposed logs and SQL queries leaking user data.",
        "cover_title": "EXPOSED LOGS",
        "cover_category": "BUG HUNTING",
        "cover": "/assets/img/covers/logs.svg",
    },
    "2025-07-14-Sensitive-Data-Exposure-in-a-Moodle-Config-File.md": {
        "description": "A misconfigured Moodle backup exposed database credentials and sensitive configuration.",
        "cover_title": "MOODLE CONFIG",
        "cover_category": "BUG HUNTING",
        "cover": "/assets/img/covers/moodle.svg",
    },
    "2025-08-10-fluffy.md": {
        "description": "HackTheBox Fluffy writeup: ADCS, certificate abuse, and a path from a low-privileged account to Domain Admin.",
        "cover_title": "HTB FLUFFY",
        "cover_category": "HACK THE BOX",
        "cover": "/assets/img/covers/fluffy.svg",
    },
    "2025-08-29-TombWatcher.md": {
        "description": "HackTheBox TombWatcher writeup: Active Directory, ADCS ESC13, and certificate template abuse.",
        "cover_title": "TOMBWATCHER",
        "cover_category": "HACK THE BOX",
        "cover": "/assets/img/covers/tombwatcher.svg",
    },
    "2025-09-21-expressway.md": {
        "description": "HackTheBox Expressway writeup: VPN/IKE enumeration, CVE exploitation, and Linux privilege escalation.",
        "cover_title": "EXPRESSWAY",
        "cover_category": "HACK THE BOX",
        "cover": "/assets/img/covers/expressway.svg",
    },
    "2025-09-22-previous.md": {
        "description": "HackTheBox Previous writeup: Terraform state, credential leaks, and Linux privilege escalation.",
        "cover_title": "PREVIOUS",
        "cover_category": "HACK THE BOX",
        "cover": "/assets/img/covers/previous.svg",
    },
    "2025-09-30-artificial.md": {
        "description": "HackTheBox Artificial writeup: Docker, restic snapshots, and exploiting a vulnerable ML pipeline.",
        "cover_title": "ARTIFICIAL",
        "cover_category": "HACK THE BOX",
        "cover": "/assets/img/covers/artificial.svg",
    },
    "2025-10-28-eWPTX.md": {
        "description": "My eWPTXv3 exam experience: preparation, exam structure, and tips for passing in seven hours.",
        "cover_title": "EWPTX",
        "cover_category": "CERTIFICATION",
        "cover": "/assets/img/covers/ewptx.svg",
    },
    "2026-06-13-ICMTC-2026.md": {
        "description": "ICMTC 2026 CTF writeups: Black Box, Endgame, CatchEmAll, and Osuvox Forums.",
        "cover_title": "ICMTC 2026",
        "cover_category": "CTF",
        "cover": "/assets/img/covers/icmtc.svg",
    },
    "2026-5-5-Connect-Android-Studio-Emulator-on-Windows-to-Your-Kali-Linuxs.md": {
        "description": "Connect an Android Studio emulator on Windows to a Kali Linux VM with ADB for mobile testing.",
        "cover_title": "ANDROID ADB",
        "cover_category": "ANDROID PENTEST",
        "cover": "/assets/img/covers/android.svg",
    },
}

HUGE_TITLE = "Bypass of Username Policy - *Breaking the Rules with a Simple Trick*"


def yaml_string(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


for name, meta in META.items():
    path = POSTS / name
    text = path.read_text(encoding="utf-8")
    newline = "\r\n" if "\r\n" in text else "\n"
    text = text.replace("\r\n", "\n")

    if not text.startswith("---\n"):
        raise SystemExit(f"no front matter: {name}")
    end = text.find("\n---", 4)
    if end == -1:
        raise SystemExit(f"bad front matter: {name}")
    front = text[4:end]
    body = text[end + 4:]

    # Drop fields we are replacing.
    lines = []
    for line in front.split("\n"):
        if line.startswith(("description:", "cover_title:", "cover_category:", "cover:")):
            continue
        lines.append(line)

    # Insert new fields just before the closing delimiter.
    additions = [
        f"description: {yaml_string(meta['description'])}",
        f"cover_title: {yaml_string(meta['cover_title'])}",
        f"cover_category: {yaml_string(meta['cover_category'])}",
        f"cover: {yaml_string(meta['cover'])}",
    ]
    front = "\n".join(lines + additions)

    # The original first H1 duplicates the post title shown by the layout.
    body = body.lstrip("\n")
    if body.startswith(f"# {HUGE_TITLE}"):
        body = body.split("\n", 1)[1].lstrip("\n")

    out = f"---\n{front}\n---\n\n{body}"
    out = out.replace("\n", newline)
    path.write_text(out, encoding="utf-8", newline="")

print(f"updated {len(META)} posts")
