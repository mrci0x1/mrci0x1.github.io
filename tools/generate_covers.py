#!/usr/bin/env python3
"""Generate monochrome technical cover art for the article cards.

The SVGs intentionally contain no title text: titles are real HTML overlaid on
the card, so they stay selectable and scale with the layout.
"""
from pathlib import Path
import random

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "img" / "covers"
OUT.mkdir(parents=True, exist_ok=True)

W, H = 1440, 810
GLYPHS = "01<>[]{}()/\\|=+*#@$%&;:.,"
MONO = "'IBM Plex Mono', 'Courier New', monospace"


def esc(value: str) -> str:
    return (
        value.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def line(x1, y1, x2, y2, o=0.55, w=1.2, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (
        f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" '
        f'stroke="#e8e8e8" stroke-opacity="{o}" stroke-width="{w}"{d}/>'
    )


def path(d, o=0.55, w=1.2, dash=None, fill="none", marker=False):
    extra = f' stroke-dasharray="{dash}"' if dash else ""
    m = ' marker-end="url(#arrow)"' if marker else ""
    return (
        f'<path d="{d}" fill="{fill}" stroke="#e8e8e8" stroke-opacity="{o}" '
        f'stroke-width="{w}"{extra}{m}/>'
    )


def rect(x, y, w, h, rx=0, o=0.5, sw=1.2, dash=None, fill="none"):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" '
        f'stroke="#e8e8e8" stroke-opacity="{o}" stroke-width="{sw}"{d}/>'
    )


def circle(cx, cy, r, o=0.55, sw=1.2, fill="none", dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (
        f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" '
        f'stroke="#e8e8e8" stroke-opacity="{o}" stroke-width="{sw}"{d}/>'
    )


def txt(x, y, s, size=11, o=0.62, spacing=1.8, anchor="start", family=MONO, weight=400):
    return (
        f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" '
        f'font-weight="{weight}" letter-spacing="{spacing}" fill="#e8e8e8" '
        f'fill-opacity="{o}" text-anchor="{anchor}">{esc(s)}</text>'
    )


def glyphs(rng, count, x0, x1, y0, y1, bright_bias=0.0):
    out = []
    for _ in range(count):
        x = rng.uniform(x0, x1)
        y = rng.uniform(y0, y1)
        size = rng.uniform(9, 22)
        o = rng.uniform(0.03, 0.16) + bright_bias * rng.uniform(0.0, 0.12)
        g = rng.choice(GLYPHS)
        out.append(txt(x, y, g, size=round(size, 1), o=round(o, 3), spacing=0))
    return "".join(out)


def defs():
    return """
<defs>
  <radialGradient id="bg" cx="72%" cy="48%" r="72%">
    <stop offset="0%" stop-color="#161616"/>
    <stop offset="55%" stop-color="#090909"/>
    <stop offset="100%" stop-color="#030303"/>
  </radialGradient>
  <linearGradient id="leftfade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#000" stop-opacity=".98"/>
    <stop offset="58%" stop-color="#000" stop-opacity=".72"/>
    <stop offset="100%" stop-color="#000" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="halo" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#fff" stop-opacity=".18"/>
    <stop offset="45%" stop-color="#fff" stop-opacity=".06"/>
    <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>
  <filter id="glow" x="-80%" y="-80%" width="260%" height="260%">
    <feGaussianBlur stdDeviation="5" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="soft" x="-80%" y="-80%" width="260%" height="260%">
    <feGaussianBlur stdDeviation="12"/>
  </filter>
  <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M 0 0 L 10 5 L 0 10 z" fill="#e8e8e8" fill-opacity=".7"/>
  </marker>
  <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse">
    <circle cx="1" cy="1" r="1" fill="#fff" fill-opacity=".10"/>
  </pattern>
</defs>"""


def frame(rng, theme):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
{defs()}
<rect width="{W}" height="{H}" fill="url(#bg)"/>
<rect width="{W}" height="{H}" fill="url(#dots)"/>
<g opacity=".55">
  <line x1="0" y1="202" x2="{W}" y2="202" stroke="#fff" stroke-opacity=".04"/>
  <line x1="0" y1="608" x2="{W}" y2="608" stroke="#fff" stroke-opacity=".04"/>
  <line x1="762" y1="0" x2="762" y2="{H}" stroke="#fff" stroke-opacity=".035"/>
  <line x1="1188" y1="0" x2="1188" y2="{H}" stroke="#fff" stroke-opacity=".035"/>
</g>
<ellipse cx="1080" cy="410" rx="470" ry="330" fill="url(#halo)"/>
{glyphs(rng, 300, 700, 1420, 70, 760, 0.25)}
<rect x="0" y="0" width="880" height="{H}" fill="url(#leftfade)"/>
<g>{theme}</g>
{txt(1336, 748, f"{rng.randint(2, 9)}{rng.randint(0, 9)} / 81", size=9, o=0.25, spacing=1.2, anchor="middle")}
{txt(40, 760, "MRCI0X1", size=10, o=0.28, spacing=3)}
</svg>"""


def theme_username(rng):
    return f"""
<g filter="url(#glow)">
  {circle(1050, 405, 205, o=0.12)}
  {circle(1050, 405, 205, o=0.10, sw=1, dash="2 10")}
</g>
{txt(820, 205, "INPUT / POLICY", size=10, o=0.5)}
{rect(820, 318, 380, 84, 10, o=0.6)}
{txt(850, 370, "&lt;username&gt;", size=24, o=0.9, spacing=0)}
{line(848, 382, 1172, 382, o=0.2)}
{line(988, 351, 988, 374, o=0.9, w=1.6)}
{txt(820, 440, "user@name", size=12, o=0.5, spacing=0.5)}
{txt(1030, 440, "0123", size=12, o=0.35, spacing=0.5)}
{line(1028, 434, 1074, 434, o=0.5)}
{circle(1280, 330, 26, o=0.65)}
{path("M1268 330 l8 9 l16 -19", o=0.95, w=2)}
{circle(1280, 430, 26, o=0.35)}
{path("M1269 419 l22 22 M1291 419 l-22 22", o=0.5, w=1.4)}
{path("M1238 360 C1270 360 1270 400 1248 400", o=0.3, dash="4 6", marker=True)}
{txt(1194, 530, "USER[0] == USER[1]", size=11, o=0.42, spacing=0.6)}
{path("M1006 470 L1078 590 L1170 560", o=0.25, dash="3 7")}
{rect(900, 560, 300, 76, 8, o=0.28, dash="3 7")}
{txt(922, 595, "REGISTER", size=10, o=0.5)}
{txt(922, 616, "name=...", size=12, o=0.75, spacing=0)}
{txt(1150, 616, "BYPASS", size=10, o=0.9, spacing=2)}
{circle(1098, 405, 4, o=1, fill="#fff")}
{circle(1196, 388, 3, o=0.8, fill="#fff")}
"""


def theme_logs(rng):
    return f"""
{txt(820, 190, "REQUEST / RESPONSE", size=10, o=0.5)}
{rect(820, 222, 420, 272, 10, o=0.55)}
{line(820, 258, 1240, 258, o=0.35)}
{circle(842, 240, 4, o=0.7, fill="#fff")}
{circle(858, 240, 4, o=0.4)}
{circle(874, 240, 4, o=0.25)}
{txt(1142, 245, "access.log", size=9, o=0.4)}
{txt(846, 300, "GET /debug.log", size=12, o=0.8, spacing=0)}
{txt(846, 328, "200 OK  2.4 KB", size=12, o=0.5, spacing=0)}
{txt(846, 366, "SELECT * FROM users;", size=12, o=0.85, spacing=0)}
{txt(846, 394, "id | name | pass", size=12, o=0.45, spacing=0)}
{txt(846, 422, "1  | root | ****", size=12, o=0.6, spacing=0)}
{txt(846, 450, "2  | anas | ****", size=12, o=0.35, spacing=0)}
{path("M1240 336 C1300 336 1300 430 1240 430", o=0.35, dash="4 6", marker=True)}
{rect(1060, 520, 270, 120, 8, o=0.42)}
<ellipse cx="1195" cy="552" rx="86" ry="22" stroke="#e8e8e8" stroke-opacity=".5" fill="none"/>
{path("M1109 552 v60 a86 22 0 0 0 172 0 v-60", o=0.5)}
{path("M1109 580 h172", o=0.25, dash="3 6")}
{txt(1150, 668, "USER DATA", size=10, o=0.55, spacing=2.2)}
{txt(1186, 628, "01", size=9, o=0.4, spacing=1)}
{path("M1002 560 L1090 560", o=0.3, dash="3 6", marker=True)}
"""


def theme_moodle(rng):
    return f"""
{txt(810, 200, "PUBLIC / BACKUP", size=10, o=0.5)}
{path("M840 230 h250 l60 60 v250 h-310 z", o=0.5, w=1.3)}
{path("M1090 230 v60 h60", o=0.5)}
{txt(862, 272, "config.php", size=15, o=0.85, spacing=0.3)}
{line(862, 300, 1154, 300, o=0.2)}
{txt(862, 336, "$CFG-&gt;dbuser", size=11, o=0.5, spacing=0)}
{txt(862, 358, "$CFG-&gt;dbpass", size=11, o=0.5, spacing=0)}
{txt(862, 380, "$CFG-&gt;wwwroot", size=11, o=0.35, spacing=0)}
{line(862, 394, 1100, 394, o=0.18)}
{txt(862, 432, "dbhost = 10.10.11.7", size=11, o=0.65, spacing=0)}
{txt(862, 454, "user   = moodle", size=11, o=0.55, spacing=0)}
{txt(862, 476, "pass   = ********", size=11, o=0.8, spacing=0)}
{circle(1194, 500, 78, o=0.5)}
{circle(1194, 500, 46, o=0.28, dash="3 7")}
<g stroke="#e8e8e8" stroke-opacity=".5" fill="none">
  <path d="M1194 408 v18 M1194 574 v18 M1102 500 h18 M1268 500 h18"/>
  <path d="M1130 436 l13 13 M1245 547 l13 13 M1258 436 l-13 13 M1143 547 l-13 13"/>
</g>
{txt(1194, 505, "CFG", size=12, o=0.7, spacing=2, anchor="middle")}
{path("M1160 610 L1110 670", o=0.3, dash="3 6", marker=True)}
{rect(960, 666, 260, 56, 8, o=0.25, dash="3 7")}
{txt(982, 699, "MOODLE BACKUP", size=10, o=0.5, spacing=1.8)}
{circle(822, 660, 38, o=0.35)}
{txt(822, 664, "!", size=24, o=0.6, spacing=0, anchor="middle")}
"""


def theme_fluffy(rng):
    return f"""
{txt(810, 192, "HACK THE BOX / WINDOWS", size=10, o=0.5)}
<g filter="url(#glow)">
  {path("M860 610 L980 680 L1130 600 L1010 530 Z", o=0.6)}
  {path("M860 610 L860 470 L1010 400 L1010 530 Z", o=0.45)}
  {path("M1130 600 L1130 460 L1010 400", o=0.45)}
  {path("M935 475 L935 615 M1070 450 L1070 590", o=0.16, dash="3 7")}
</g>
{txt(858, 700, "IMPORT", size=9, o=0.45, spacing=2)}
{txt(1088, 700, "EXPORT", size=9, o=0.45, spacing=2)}
{circle(900, 250, 22, o=0.55)}
{circle(1010, 212, 22, o=0.55)}
{circle(1120, 250, 22, o=0.55)}
{path("M922 250 L988 218 M1032 218 L1098 246", o=0.35, marker=True)}
{rect(960, 300, 250, 60, 8, o=0.4, dash="3 7")}
{txt(982, 337, "CN=ADMINISTRATOR", size=10, o=0.65, spacing=0.8)}
{txt(1220, 330, "ADCS", size=13, o=0.8, spacing=3)}
{circle(1290, 410, 54, o=0.55)}
{path("M1252 448 l-22 44 l30 -10 l18 26 l16 -10 l-18 -26 l28 -8 z", o=0.5)}
{txt(1290, 417, "ESC", size=12, o=0.85, spacing=2, anchor="middle")}
{path("M1210 370 C1242 380 1250 395 1250 404", o=0.3, dash="4 6", marker=True)}
{txt(810, 760, "DOMAIN ADMIN PATH", size=9, o=0.25, spacing=2.4)}
"""


def theme_tomb(rng):
    return f"""
{txt(806, 192, "HACK THE BOX / ADCS", size=10, o=0.5)}
<g filter="url(#glow)">
  {path("M830 680 v-250 a100 100 0 0 1 200 0 v250 z", o=0.55)}
  {path("M862 680 v-240 a68 68 0 0 1 136 0 v240 z", o=0.18, dash="3 8")}
</g>
{txt(875, 480, "TOMB", size=34, o=0.32, spacing=5, anchor="middle")}
{circle(930, 540, 20, o=0.55)}
{line(930, 560, 930, 600, o=0.5)}
{line(912, 580, 948, 580, o=0.5)}
{txt(806, 730, "TEMPLATE / ESC13", size=9, o=0.4, spacing=2)}
{rect(1090, 250, 250, 300, 8, o=0.5)}
{line(1090, 310, 1340, 310, o=0.22)}
{txt(1112, 290, "CERTIFICATE", size=10, o=0.6, spacing=2)}
{txt(1112, 350, "SUBJECT", size=9, o=0.35, spacing=1.6)}
{txt(1112, 376, "CN=TOMBWATCHER", size=11, o=0.7, spacing=0.4)}
{txt(1112, 416, "EKU", size=9, o=0.35, spacing=1.6)}
{txt(1112, 442, "CLIENT AUTH", size=11, o=0.6, spacing=0.4)}
{txt(1112, 482, "ISSUED", size=9, o=0.35, spacing=1.6)}
{txt(1112, 508, "ADCS-CA", size=11, o=0.6, spacing=0.4)}
{circle(1260, 548, 34, o=0.6)}
{path("M1260 514 l-8 50 l8 -12 l8 12 z", o=0.45)}
{txt(1260, 552, "DC", size=10, o=0.8, spacing=1, anchor="middle")}
{path("M1030 500 C1070 520 1080 540 1090 548", o=0.3, dash="4 6", marker=True)}
"""


def theme_expressway(rng):
    return f"""
{txt(806, 192, "HACK THE BOX / LINUX", size=10, o=0.5)}
{rect(800, 300, 170, 150, 10, o=0.5)}
{txt(826, 336, "VPN GW", size=10, o=0.55, spacing=1.6)}
{rect(824, 360, 122, 62, 5, o=0.3, dash="3 6")}
{txt(842, 397, "IKE :500", size=11, o=0.7, spacing=0)}
{rect(1200, 300, 170, 150, 10, o=0.5)}
{txt(1226, 336, "TARGET", size=10, o=0.55, spacing=1.6)}
{rect(1224, 360, 122, 62, 5, o=0.3, dash="3 6")}
{txt(1242, 397, "10.10.11.7", size=11, o=0.7, spacing=0)}
{path("M970 360 C1030 320 1120 320 1200 360", o=0.35, dash="5 8", marker=True)}
{path("M1200 420 C1120 460 1030 460 970 420", o=0.25, dash="5 8", marker=True)}
{circle(1085, 365, 18, o=0.6)}
{rect(1074, 368, 22, 18, 3, o=0.5)}
{path("M1079 368 v-7 a6 6 0 0 1 12 0 v7", o=0.5)}
{txt(1085, 440, "CVE", size=10, o=0.75, spacing=2, anchor="middle")}
{txt(1085, 475, "TUNNEL", size=9, o=0.35, spacing=2.4, anchor="middle")}
{txt(806, 560, "PSK / AGGRESSIVE MODE", size=10, o=0.4, spacing=1.6)}
{line(806, 580, 1120, 580, o=0.2)}
{path("M806 620 L920 620 L920 650 L1050 650", o=0.18, dash="3 7")}
{circle(1050, 650, 4, o=0.7, fill="#fff")}
{txt(1080, 656, "ROOT", size=9, o=0.5, spacing=2)}
{path("M1340 520 l40 -30 M1350 542 l50 -10", o=0.2, dash="2 8")}
"""


def theme_previous(rng):
    return f"""
{txt(806, 192, "HACK THE BOX / TERRAFORM", size=10, o=0.5)}
<g filter="url(#soft)" opacity=".5">
  <ellipse cx="1060" cy="400" rx="250" ry="130" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="30"/>
</g>
<g>
  {path("M900 470 L1000 415 L1100 470 L1000 525 Z", o=0.5)}
  {path("M900 470 v-120 L1000 297 L1000 415 M1100 470 v-120 L1000 297", o=0.4)}
  {path("M920 355 L1020 300 L1120 355 L1020 410 Z", o=0.2, dash="3 6")}
</g>
{path("M820 640 h250", o=0.35)}
{txt(820, 622, "terraform apply", size=13, o=0.8, spacing=0)}
{txt(820, 664, "&gt; 3 added, 0 changed", size=11, o=0.45, spacing=0)}
{rect(1130, 590, 230, 110, 8, o=0.4)}
{txt(1152, 624, "terraform.tfstate", size=10, o=0.7, spacing=0)}
{line(1152, 638, 1336, 638, o=0.2)}
{txt(1152, 662, '"password": "..."', size=10, o=0.45, spacing=0)}
{txt(1152, 682, '"user": "root"', size=10, o=0.35, spacing=0)}
{path("M1100 500 C1150 520 1170 550 1180 585", o=0.3, dash="4 7", marker=True)}
{circle(1245, 320, 86, o=0.25, dash="2 9")}
{txt(1245, 325, "STATE", size=11, o=0.45, spacing=3, anchor="middle")}
{circle(1245, 320, 5, o=0.8, fill="#fff")}
"""


def theme_artificial(rng):
    return f"""
{txt(806, 192, "HACK THE BOX / DOCKER", size=10, o=0.5)}
{rect(830, 560, 190, 120, 8, o=0.45)}
{rect(852, 530, 190, 120, 8, o=0.45)}
{rect(874, 500, 190, 120, 8, o=0.45)}
{txt(896, 540, "web", size=10, o=0.45, spacing=1.4)}
{txt(874, 570, "api", size=10, o=0.45, spacing=1.4)}
{txt(852, 600, "cache", size=10, o=0.45, spacing=1.4)}
{txt(830, 630, "registry", size=10, o=0.45, spacing=1.4)}
{path("M1070 560 C1130 530 1140 470 1110 430", o=0.3, dash="3 7", marker=True)}
<g transform="translate(1160 300)">
  {circle(0, 0, 72, o=0.55)}
  {circle(0, 0, 42, o=0.25, dash="2 8")}
  {path("M0 -72 v18 M0 72 v-18 M-72 0 h18 M72 0 h-18", o=0.45)}
  {path("M-34 -40 L34 40", o=0.25)}
  <circle cx="-18" cy="-18" r="5" fill="#fff" fill-opacity=".8"/>
  <circle cx="22" cy="10" r="4" fill="#fff" fill-opacity=".6"/>
  <circle cx="0" cy="34" r="4" fill="#fff" fill-opacity=".5"/>
</g>
{txt(1160, 400, "RESTIC", size=10, o=0.55, spacing=2.4, anchor="middle")}
{txt(1160, 420, "SNAPSHOT", size=9, o=0.3, spacing=1.8, anchor="middle")}
{rect(1180, 540, 200, 100, 8, o=0.35, dash="3 7")}
{txt(1202, 575, "ML MODEL", size=10, o=0.55, spacing=2)}
{txt(1202, 610, "pickle.load()", size=11, o=0.7, spacing=0)}
{path("M1180 590 C1140 590 1120 600 1100 620", o=0.25, dash="3 6")}
"""


def theme_ewptx(rng):
    return f"""
{txt(806, 192, "INE / WEB PENETRATION", size=10, o=0.5)}
{rect(860, 230, 420, 300, 10, o=0.55)}
{rect(884, 254, 372, 252, 4, o=0.2, dash="3 7")}
{txt(884, 292, "CERTIFICATE OF ACHIEVEMENT", size=9, o=0.35, spacing=2)}
{txt(884, 350, "eWPTX", size=44, o=0.9, spacing=6)}
{txt(884, 384, "WEB PENETRATION TESTER", size=11, o=0.5, spacing=2.2)}
{line(884, 420, 1180, 420, o=0.2)}
{txt(884, 450, "MOHAMED MAHMOUD", size=11, o=0.65, spacing=1.4)}
{txt(884, 474, "2025 / INE", size=9, o=0.35, spacing=1.4)}
{circle(1218, 476, 34, o=0.6)}
{circle(1218, 476, 22, o=0.3, dash="2 5")}
{txt(1218, 481, "PASS", size=8, o=0.7, spacing=1.2, anchor="middle")}
{path("M1200 510 l-14 44 l20 -10 l10 20 l12 -6 l-10 -20 l24 -6 z", o=0.45)}
{txt(806, 620, "7H / 18H", size=18, o=0.35, spacing=3)}
{line(806, 642, 930, 642, o=0.2)}
{txt(806, 672, "EXAM WINDOW", size=9, o=0.3, spacing=1.8)}
{path("M1300 200 l30 -30 M1320 220 l30 -10", o=0.2, dash="2 7")}
"""


def theme_icmtc(rng):
    return f"""
{txt(806, 192, "MILITARY TECHNICAL COLLEGE", size=10, o=0.5)}
{line(860, 250, 860, 560, o=0.6, w=1.5)}
<path d="M860 255 C950 225 1040 285 1130 255 L1130 360 C1040 390 950 330 860 360 Z" fill="#e8e8e8" fill-opacity=".06" stroke="#e8e8e8" stroke-opacity=".6"/>
{txt(946, 310, "CTF", size=26, o=0.85, spacing=6)}
{txt(946, 340, "2026", size=10, o=0.5, spacing=4)}
<g>
  {circle(1010, 520, 110, o=0.28, dash="2 8")}
  {circle(1010, 520, 70, o=0.18, dash="2 8")}
  {line(900, 520, 1120, 520, o=0.2)}
  {line(1010, 410, 1010, 630, o=0.2)}
  <circle cx="1010" cy="520" r="4" fill="#fff" fill-opacity=".8"/>
  <circle cx="1080" cy="470" r="3" fill="#fff" fill-opacity=".6"/>
  <circle cx="950" cy="570" r="3" fill="#fff" fill-opacity=".45"/>
</g>
{txt(1210, 430, "01 BLACK BOX", size=9, o=0.5, spacing=1.6)}
{txt(1210, 462, "02 ENDGAME", size=9, o=0.5, spacing=1.6)}
{txt(1210, 494, "03 CATCH'EM ALL", size=9, o=0.5, spacing=1.6)}
{txt(1210, 526, "04 OSUVOX", size=9, o=0.5, spacing=1.6)}
{path("M1198 430 h-50 M1198 462 h-90 M1198 494 h-70 M1198 526 h-100", o=0.2, dash="2 5")}
{txt(806, 700, "TOP 12 / FINALS", size=9, o=0.3, spacing=2)}
"""


def theme_android(rng):
    return f"""
{txt(806, 192, "ANDROID / PENTEST", size=10, o=0.5)}
{rect(860, 240, 190, 340, 22, o=0.55)}
{rect(878, 270, 154, 270, 6, o=0.22, dash="3 7")}
{line(930, 255, 980, 255, o=0.4)}
{circle(955, 560, 9, o=0.4)}
{txt(900, 330, "emulator", size=11, o=0.55, spacing=0)}
{txt(900, 360, "5554", size=12, o=0.75, spacing=0)}
{line(900, 390, 1010, 390, o=0.18)}
{txt(900, 424, "adb devices", size=10, o=0.5, spacing=0)}
{txt(900, 452, "10.0.2.2", size=10, o=0.4, spacing=0)}
{path("M1050 410 C1110 410 1110 360 1170 360", o=0.45, dash="5 7", marker=True)}
{path("M1170 460 C1110 460 1110 500 1050 500", o=0.3, dash="5 7", marker=True)}
{txt(1090, 395, "ADB", size=9, o=0.6, spacing=2)}
{rect(1170, 300, 210, 220, 10, o=0.5)}
{line(1170, 340, 1380, 340, o=0.25)}
{txt(1192, 330, "KALI", size=10, o=0.55, spacing=2)}
{txt(1192, 384, "$ adb connect", size=11, o=0.8, spacing=0)}
{txt(1192, 412, "10.0.2.2:5555", size=11, o=0.6, spacing=0)}
{txt(1192, 448, "connected", size=11, o=0.5, spacing=0)}
{txt(1192, 480, "device", size=11, o=0.3, spacing=0)}
{circle(1340, 550, 26, o=0.3, dash="2 6")}
{txt(1340, 554, "USB", size=8, o=0.5, spacing=1, anchor="middle")}
{txt(806, 680, "VIRTUAL NETWORK / 10.0.2.0", size=9, o=0.3, spacing=1.8)}
"""


THEMES = {
    "username": theme_username,
    "logs": theme_logs,
    "moodle": theme_moodle,
    "fluffy": theme_fluffy,
    "tombwatcher": theme_tomb,
    "expressway": theme_expressway,
    "previous": theme_previous,
    "artificial": theme_artificial,
    "ewptx": theme_ewptx,
    "icmtc": theme_icmtc,
    "android": theme_android,
}

for i, (name, builder) in enumerate(THEMES.items()):
    rng = random.Random(2026 + i * 97)
    svg = frame(rng, builder(rng))
    (OUT / f"{name}.svg").write_text(svg, encoding="utf-8")
    print("wrote", name)
