"""Draw the stamp and write every size of it we use. Needs pillow."""

from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "assets"
COLOURS = {
    "p": "#edf8f3",  # paper
    "s": "#0b1730",  # space
    "a": "#90c9df",  # air
    "o": "#327bb0",
    "d": "#1c497b",
    "l": "#73ac86",
    "g": "#306e68",
}
GLOBE = [
    "..aapo..",
    ".apploo.",
    "aolllood",
    "oollllod",
    "opolllod",
    "ooppogdd",
    ".oooggd.",
    "..oddd..",
]


def stamp():
    """16 × 16: perforated paper, a window of space, and the dot."""
    rows = [["." for _ in range(16)] for _ in range(16)]
    for y in range(16):
        for x in range(16):
            ring = min(x, y, 15 - x, 15 - y)
            if ring == 0:
                along = x if y in (0, 15) else y
                rows[y][x] = "p" if along % 3 else "."
            else:
                rows[y][x] = "p" if ring == 1 else "s"
    for y, row in enumerate(GLOBE):
        for x, c in enumerate(row):
            if c != ".":
                rows[y + 4][x + 4] = c
    return rows


def svg(rows, colours):
    paths = {}
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            run = x
            while run < len(row) and row[run] == row[x]:
                run += 1
            if row[x] in colours:
                paths.setdefault(colours[row[x]], []).append(
                    f"M{x} {y}h{run - x}v1h-{run - x}z"
                )
            x = run
    body = "".join(f'<path fill="{c}" d="{"".join(d)}"/>' for c, d in paths.items())
    size = len(rows)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" '
        f'shape-rendering="crispEdges">{body}</svg>\n'
    )


def png(rows, scale, pad=0, background=None):
    size = len(rows)
    image = Image.new("RGBA", (size + 2 * pad,) * 2, background or (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c in COLOURS:
                image.putpixel(
                    (x + pad, y + pad),
                    tuple(bytes.fromhex(COLOURS[c][1:])) + (255,),
                )
    return image.resize((image.width * scale,) * 2, Image.NEAREST)


if __name__ == "__main__":
    rows = stamp()
    (OUT / "stamp.svg").write_text(svg(rows, COLOURS))
    # On white or cloud the paper would vanish, so it goes a few shades deeper.
    (OUT / "stamp-light.svg").write_text(svg(rows, COLOURS | {"p": "#90c9df"}))
    # One ink: paper stays solid, the dot is knocked out of the window.
    ink = [["i" if c not in ".s" else "." for c in row] for row in rows]
    for name, colour in (("ink", "#102746"), ("paper", "#edf8f3")):
        (OUT / f"stamp-{name}.svg").write_text(svg(ink, {"i": colour}))
    png(rows, 2).save(OUT / "favicon-32.png")
    png(rows, 64).save(OUT / "stamp-1024.png")
    png(rows, 9, pad=2, background="#102746").save(OUT / "apple-touch-icon.png")
