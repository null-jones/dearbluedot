# dearbluedot.com

The website and brand guide for Dear Blue Dot Press, a small studio in Calgary.

Plain HTML, CSS and JavaScript, with no build step and no trackers. GitHub Pages
serves the `main` branch as it is, so pushing to `main` publishes.

    python3 -m http.server 4173    # then open http://localhost:4173

| | |
|---|---|
| `index.html`, `site.js`, `style.css` | the letter |
| `brand/` | the brand guide |
| `palette.js` | every colour (`style.css` repeats them as variables) |
| `globe.js`, `calgary.js`, `sprites.js` | the pixel art, drawn in code |
| `tools/` | makes the pixel typeface, the stamp and the share image |

Add `?sky=dawn`, `day`, `dusk` or `night` to the address to see each sky.
Otherwise it follows the sun in Calgary.

## Before you push

After changing any script or stylesheet:

    python3 tools/version.py

It gives the files new addresses, so returning visitors never get a mix of old
and new ones.

## When Little Blue Marble opens

Change “Opening soon” in `index.html`.

## Remaking the assets

    python tools/build_fonts.py path/to/Fraunces.woff2   # fonttools brotli pillow numpy
    python tools/build_marks.py                          # pillow

For the share image, serve the site and run Chrome with `--headless=new
--hide-scrollbars --window-size=1200,630 --virtual-time-budget=4000
--screenshot=assets/og.png http://localhost:4173/tools/og.html`.

`assets/print.webp` is a real print file, shrunk for the web: the shop's own
renderer, its Classic layout on black, and the GOES-19 image from 16 July 2026
at 17:00 UTC. If the shop changes its layouts, render it again there. The frame
and mount around it are drawn in `style.css`.

## Moving dearbluedot.com here from Squarespace

1. In this repository: Settings → Pages → Custom domain → `dearbluedot.com`.
   Do this first, so nobody else can claim the domain on GitHub.
2. In Squarespace: Domains → `dearbluedot.com` → DNS. Delete the Squarespace
   website records (the four `A` records and the `www` `CNAME`), then add:

   | Type | Host | Value |
   |---|---|---|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | null-jones.github.io |

   Keep the `TXT` records. They stop other people sending email as this domain.
3. Once GitHub's DNS check passes, tick **Enforce HTTPS** on the same page.
4. Only then cancel the Squarespace website plan. Keep the domain registration.

## Credits

Coastlines are from NASA Blue Marble. The satellite image is NOAA's.
Fraunces is by The Fraunces Project Authors, and Dear Blue Dot Pixel is drawn
from it; both are under the [SIL Open Font License](fonts/OFL.txt).
