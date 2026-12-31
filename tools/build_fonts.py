"""Build the site's two typefaces from Fraunces (SIL Open Font License 1.1).

    python tools/build_fonts.py path/to/Fraunces.woff2   # variable: opsz, wght

fonts/dear-blue-dot-pixel.woff2  Fraunces redrawn on a 20-pixel grid. Set it at
                                 a multiple of 20px so its pixels stay square.
fonts/fraunces.woff2             Fraunces itself, cut down to the characters we use.

Needs: fonttools, brotli, pillow, numpy.
"""

import io
import sys
from pathlib import Path

import numpy as np
from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "fonts"
GRID = 20  # pixels per em
UNIT = 50  # font units per pixel
OVER = 16  # supersampling
WEIGHT, OPSZ = 560, 14
THRESHOLD = 0.47
TEXT = (
    "".join(map(chr, range(0x20, 0x7F)))
    + "".join(map(chr, range(0xA0, 0x100)))
    + "‘’“”–—…•−×"
)
ARROW = [".....#...", ".....##..", ".....###.", "#########", ".....###.", ".....##..", ".....#..."]


def rasterise(font, char, ascent):
    """The glyph as a grid of booleans, plus its left edge, top edge and advance."""
    canvas = Image.new("L", (GRID * OVER * 3, GRID * OVER * 2), 0)
    ImageDraw.Draw(canvas).text(
        (GRID * OVER, ascent * OVER), char, font=font, fill=255, anchor="ls"
    )
    ink = np.asarray(canvas, dtype=float) / 255
    if not ink.any():
        return None, 0, 5  # the space
    # Slide the glyph sideways to where its stems land most cleanly on the grid.
    best = None
    for dx in range(-5, 6):
        cells = (
            np.roll(ink, dx, axis=1)
            .reshape(GRID * 2, OVER, GRID * 3, OVER)
            .mean(axis=(1, 3))
        )
        score = np.abs(cells - 0.5)[cells > 0.02].mean() - abs(dx) * 0.004
        if best is None or score > best[0]:
            best = (score, cells)
    cells = best[1] > THRESHOLD
    # Space it from the ink outward, so rounding never lands on one side only.
    drawn = np.flatnonzero(cells.any(axis=0))
    true = np.flatnonzero(ink.any(axis=0)) / OVER - GRID
    before = max(0, round(true[0] + 0.1))
    after = max(0, round(font.getlength(char) / OVER - true[-1] - 0.05))
    return cells, drawn[0] - before, before + drawn[-1] - drawn[0] + 1 + after


def outline(cells, left, baseline):
    """Trace the filled cells into closed contours, clockwise around ink."""
    h, w = cells.shape
    filled = lambda x, y: 0 <= x < w and 0 <= y < h and cells[y, x]
    edges = {}
    for y in range(h):
        for x in range(w):
            if not cells[y, x]:
                continue
            for hidden, a, b in (
                (filled(x, y - 1), (x, y), (x + 1, y)),
                (filled(x + 1, y), (x + 1, y), (x + 1, y + 1)),
                (filled(x, y + 1), (x + 1, y + 1), (x, y + 1)),
                (filled(x - 1, y), (x, y + 1), (x, y)),
            ):
                if not hidden:
                    edges.setdefault(a, []).append(b)
    pen = TTGlyphPen(None)
    while edges:
        start = point = next(iter(edges))
        path, heading = [], None
        while True:
            options = edges[point]
            pick = 0
            if len(options) > 1 and heading:
                # Two pixels touching at a corner: turn right, keep them apart.
                right = (-heading[1], heading[0])
                pick = next(
                    i
                    for i, o in enumerate(options)
                    if (o[0] - point[0], o[1] - point[1]) == right
                )
            following = options.pop(pick)
            if not options:
                del edges[point]
            step = (following[0] - point[0], following[1] - point[1])
            if step != heading:
                path.append(point)
            heading, point = step, following
            if point == start:
                break
        points = [((x - left) * UNIT, (baseline - y) * UNIT) for x, y in path]
        pen.moveTo(points[0])
        for p in points[1:]:
            pen.lineTo(p)
        pen.closePath()
    return pen.glyph()


def build_pixel(source):
    raw = io.BytesIO()
    plain = TTFont(source)
    plain.flavor = None
    plain.save(raw)
    raw.seek(0)
    font = ImageFont.truetype(raw, GRID * OVER)
    axes = [a.axisTag for a in plain["fvar"].axes]
    font.set_variation_by_axes([{"wght": WEIGHT, "opsz": OPSZ}[a] for a in axes])
    available = plain.getBestCmap()
    ascent = 24

    glyphs, metrics, cmap = {}, {}, {}
    empty = TTGlyphPen(None).glyph()
    glyphs[".notdef"], metrics[".notdef"] = empty, (10 * UNIT, 0)
    for char in TEXT:
        if ord(char) not in available:
            continue
        name = f"uni{ord(char):04X}"
        cells, left, advance = rasterise(font, char, ascent)
        glyphs[name] = empty if cells is None else outline(cells, left, ascent)
        metrics[name], cmap[ord(char)] = (advance * UNIT, 0), name
    arrow = np.array([[c == "#" for c in row] for row in ARROW])
    glyphs["uni2192"] = outline(arrow, -1, 8)
    metrics["uni2192"], cmap[0x2192] = (11 * UNIT, 0), "uni2192"

    fb = FontBuilder(GRID * UNIT, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    table = fb.font["glyf"]
    fb.setupHorizontalMetrics(
        {n: (a, getattr(table[n], "xMin", 0) or 0) for n, (a, _) in metrics.items()}
    )
    fb.setupHorizontalHeader(ascent=16 * UNIT, descent=-5 * UNIT)
    fb.setupNameTable(
        {
            "copyright": "Drawn from Fraunces, Copyright 2020 The Fraunces Project "
            "Authors (github.com/undercasetype/Fraunces). Dear Blue Dot Press, 2026.",
            "familyName": "Dear Blue Dot Pixel",
            "styleName": "Regular",
            "fullName": "Dear Blue Dot Pixel",
            "psName": "DearBlueDotPixel-Regular",
            "licenseDescription": "SIL Open Font License, Version 1.1",
            "licenseInfoURL": "https://openfontlicense.org",
        }
    )
    fb.setupOS2(
        sTypoAscender=16 * UNIT,
        sTypoDescender=-5 * UNIT,
        usWinAscent=20 * UNIT,
        usWinDescent=6 * UNIT,
    )
    fb.setupPost()
    fb.font.save(OUT / "dear-blue-dot-pixel.ttf")
    fb.font.flavor = "woff2"
    fb.font.save(OUT / "dear-blue-dot-pixel.woff2")


def build_text(source):
    options = subset.Options(flavor="woff2", layout_features=["*"])
    font = subset.load_font(source, options)
    cutter = subset.Subsetter(options)
    cutter.populate(text=TEXT)
    cutter.subset(font)
    subset.save_font(font, OUT / "fraunces.woff2", options)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    build_pixel(sys.argv[1])
    build_text(sys.argv[1])
