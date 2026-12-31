// Calgary in pixels: the Rockies, downtown, the Peace Bridge and a mailbox.
import { CLOUD, LAMP, POST, SKIES, SPACE } from './palette.js?v=bc1c4625'
import { drawSprite, SPRITES } from './sprites.js?v=bc1c4625'

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const threshold = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16
const hash = (x, y = 0) => {
  let n = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 7919, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

/** Which sky Calgary is under: from the sun's real height, near enough. */
export function skyNow(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const day = (date - start) / 864e5
  const tilt = -23.44 * Math.cos(2 * Math.PI * (day + 10) / 365.25) * Math.PI / 180
  const hour = date.getUTCHours() + date.getUTCMinutes() / 60 - 114.07 / 15
  const angle = (hour - 12) * Math.PI / 12
  const lat = 51.05 * Math.PI / 180
  const height = Math.asin(Math.sin(lat) * Math.sin(tilt)
    + Math.cos(lat) * Math.cos(tilt) * Math.cos(angle)) * 180 / Math.PI
  if (height > 4) return 'day'
  if (height < -7) return 'night'
  return Math.sin(angle) < 0 ? 'dawn' : 'dusk'
}

export function drawStars(ctx, w, bottom, keepClear = []) {
  const clear = (x, y) => keepClear.some(r => x > r.left && x < r.right && y > r.top && y < r.bottom)
  const stars = []
  for (let n = 0; n < w * bottom / 210; n++) {
    const x = Math.floor(hash(n, 1) * w)
    const y = Math.floor(hash(n, 2) * bottom)
    if (clear(x, y) || hash(n, 5) < (y / bottom) ** 3) continue
    const big = hash(n, 3) > .955
    ctx.fillStyle = hash(n, 4) > .93 ? LAMP : CLOUD[big ? 3 : Math.floor(hash(n, 4) * 3)]
    ctx.fillRect(x, y, 1, 1)
    if (big) stars.push([x, y])
  }
  return stars
}

/**
 * Paint the view. `skyTop` to `horizon` is sky; below it come the city, the
 * river and the near bank, GROUND rows in all. The sky and mountains go straight
 * onto `ctx`. Returns a function that draws everything nearer, moving parts and
 * all, so a cloud can pass behind a tower and a train behind a tree.
 */
export const GROUND = 60

export function drawCalgary(ctx, { w, h, skyTop, horizon, mode }) {
  const c = SKIES[mode]
  const cx = Math.floor(w / 2)
  const layer = () => new OffscreenCanvas(w, h).getContext('2d')
  const city = layer()
  const near = layer()
  const ribs = layer() // the bridge's near side, in front of whoever is crossing
  const brush = layer() // in front of the path: shrubs, the mailbox and its writer
  let pen = ctx
  const px = (x, y, colour, width = 1, height = 1) => {
    pen.fillStyle = colour
    pen.fillRect(Math.round(x), Math.round(y), width, height)
  }

  const base = horizon + 4 // where the towers stand
  const river = { top: base + 5, bottom: base + 29 }
  const lamps = []
  const geese = cx - Math.floor(w * .05) // a pair of them, who own the place
  const bridge = { length: Math.min(108, Math.floor(w * .62)) }
  bridge.left = Math.max(12, cx - 22 - bridge.length)

  drawSky()
  drawMountains()
  drawHills()
  pen = city
  drawCity()
  drawFarBank()
  drawRiver()
  pen = near
  drawFarTrees()
  drawNearBank()
  drawBridge()
  drawForeground()
  const { route, people } = plan()

  function drawSky() {
    const bands = c.sky.length - 1
    for (let y = skyTop; y < horizon; y++) {
      const t = (y - skyTop) / (horizon - skyTop) * bands
      const band = Math.floor(t)
      px(0, y, c.sky[band], w)
      for (let x = 0; x < w; x++) {
        if (t - band > threshold(x, y)) px(x, y, c.sky[Math.min(bands, band + 1)])
      }
    }
    if (mode === 'night') drawSprite(ctx, 'moon', cx + Math.floor(w * .27), horizon - 92)
    if (mode === 'dusk') drawChinook()
  }

  // A chinook arch: a lid of cloud with a clear, bright band beneath it.
  function drawChinook() {
    for (let x = 0; x < w; x++) {
      const across = (x - cx) / Math.max(w * .66, 130)
      const edge = horizon - 24 - 34 * (1 - across * across)
        + 2 * Math.sin(x * .11) + 1.4 * Math.sin(x * .31 + 2)
      for (let y = Math.floor(edge) - 38; y < edge; y++) {
        const depth = edge - y
        if (depth > 14 && (depth - 14) / 24 > threshold(x, y)) continue
        px(x, y, depth < 2 ? '#f5a854' : depth < 4.5 ? '#df7260'
          : depth < 9 ? (threshold(x, y) > (depth - 4.5) / 4.5 ? '#a35078' : '#5b4684')
            : hash(x >> 2, y) > .8 ? '#5b4684' : '#3b3a72')
      }
    }
  }

  // Two ranges: a pale one far off, then the front range with its big faces.
  function drawMountains() {
    range(31, { gap: 9, spread: 9, low: 17, tall: 9, slope: .8, snow: 7, body: [c.snow[1], c.peak[0]], ice: [c.snow[0], c.snow[1]] })
    range(11, { gap: 21, spread: 17, low: 21, tall: 21, slope: .74, snow: 15, body: c.peak, ice: c.snow })
  }

  function range(seed, { gap, spread, low, tall, slope, snow, body, ice }) {
    const peaks = []
    for (let x = -14, n = 0; x < w + 30; n++) {
      peaks.push({
        x, top: horizon - low - Math.floor(hash(n, seed) * tall),
        left: slope * (.8 + hash(n, seed + 1) * .5), right: slope * (.8 + hash(n, seed + 2) * .5),
      })
      x += gap + Math.floor(hash(n, seed + 3) * spread)
    }
    for (let x = 0; x < w; x++) {
      let owner, top = Infinity
      for (const p of peaks) {
        const away = x - p.x
        // Shoulders: each slope eases off partway down.
        const run = Math.abs(away)
        const y = p.top + (run < 7 ? run * 1.25 : 8.75 + (run - 7) * (away < 0 ? p.left : p.right)) + hash(x >> 1, p.x) * 1.6
        if (y < top) { top = y; owner = p }
      }
      for (let y = Math.floor(top); y < horizon; y++) {
        const below = y - owner.top
        const ridge = owner.x + 2.4 * Math.sin(below * .4 + owner.x) + below * .22
        const lit = x < ridge
        // Gullies run down and away from the ridge on both sides.
        const across = lit ? ridge - x : x - ridge
        const gully = Math.sin((across * 1.1 - below * .75) + owner.x) > .55
        const line = snow * (lit ? 1 : .8) + 5 * hash(x >> 1, owner.x) - across * .25
        const icy = below < line ? !(gully && below > 5) : below < line + 8 && gully && !lit
        px(x, y, icy ? ice[lit ? 0 : 1] : body[lit !== (gully && below > 8) ? 0 : 1])
      }
    }
  }

  function drawHills() {
    ;[[15, .021, 4, 0], [9, .034, 3, 1]].forEach(([up, f, amp, shade], n) => {
      for (let x = 0; x < w; x++) {
        const top = Math.floor(horizon - up - amp * Math.sin(x * f + n * 2.4) - amp * .5 * Math.sin(x * f * 2.7))
        px(x, top, c.hills[shade], 1, base + 5 - top)
        // A ragged line of trees along each crest, and a few in the folds
        const trees = hash(x, n + 40)
        if (trees > .55) px(x, top - 1, c.hills[1], 1, trees > .8 ? 2 : 1)
        if (hash(x, n + 44) > .8) px(x, top + 3 + Math.floor(hash(x, n + 45) * 6), c.hills[1], 2, 1)
      }
    })
  }

  /* ── Downtown ──────────────────────────────────────────────────────────── */

  // One tower: shaded left to right, windows on a grid. `shape` narrows a row.
  function tower(x, width, height, colours, { shape, windows = 2, lit = c.lit, pattern } = {}) {
    const top = base - height
    for (let j = 0; j < height; j++) {
      const [a, b] = shape ? shape(j) : [0, width]
      for (let i = Math.ceil(a); i < b; i++) {
        const edge = i - a
        let colour = edge < 1 ? colours[0] : i >= b - Math.max(2, width * .22) ? colours[2] : colours[1]
        const inside = edge >= 1 && i < b - 1 && j > 1
        if (inside && pattern) colour = pattern(i, j, colour) ?? colour
        else if (inside && j % 2 === 1 && i % windows === 1) {
          if (hash(x + i, j + height) < lit) {
            colour = hash(i, x + j) > .25 ? LAMP : '#fbe3ae'
            if (hash(x + i, j) > .9) lamps.push([x + i, top + j, colours[1]])
          } else colour = colours[mode === 'day' ? 2 : 0]
        }
        px(x + i, top + j, colour)
      }
    }
  }

  function drawCity() {
    const { glass, stone } = c
    const dome = w > 190 ? cx + 80 : Infinity
    // The rest of town, thinning out toward the edges. Two rows, back then front.
    const reach = Math.min(w / 2 + 6, 154)
    for (const [seed, tall, short] of [[21, 31, 9], [121, 17, 5]]) {
      for (let x = cx - reach, n = 0; x < cx + reach; n++) {
        const width = 6 + Math.floor(hash(n, seed) * 6)
        const close = 1 - Math.abs(x + 4 - cx) / reach
        const height = short + Math.floor(close * tall * (.5 + hash(n, seed + 1) * .6))
        const colours = hash(n, seed + 2) > .5 ? glass : stone
        if (x + width < dome - 1 || x > dome + 39) {
          tower(x, width, height, colours, { windows: hash(n, seed + 5) > .7 ? 3 : 2 })
          // Something on the roof
          if (hash(n, seed + 4) > .5) px(x + 2, base - height - 2, colours[2], 3, 2)
          if (hash(n, seed + 4) > .82) px(x + 3, base - height - 5, colours[2], 1, 3)
        }
        x += width + (hash(n, seed + 3) > .75 - close * .5 ? 0 : 3)
      }
    }
    const at = n => cx + n
    // Eighth Avenue Place: a cut-glass top
    tower(at(-47), 11, 49, glass, { shape: j => [Math.max(0, 7 - j), 11] })
    // Suncor Energy Centre: a slab with one shoulder cut away
    tower(at(-60), 11, 44, stone, { shape: j => [0, Math.min(11, 4 + j)] })
    // Bankers Hall: twins under gilded crowns
    for (const [x, height] of [[-34, 45], [-23, 49]]) {
      tower(at(x), 9, height, stone, { shape: j => j < 2 ? [3, 6] : j < 4 ? [2, 7] : j < 7 ? [1, 8] : [0, 9] })
      px(at(x) + 3, base - height, LAMP, 3)
      px(at(x) + 1, base - height + 7, LAMP, 7)
    }
    // Brookfield Place: tallest, with soft corners
    tower(at(14), 13, 63, glass, { shape: j => j < 1 ? [2, 11] : j < 3 ? [1, 12] : [0, 13], windows: 3 })
    // The Bow: a crescent under a lattice
    tower(at(29), 19, 58, glass, {
      shape: j => [Math.max(0, 4 - j * .8), 19 - Math.max(0, 3 - j)],
      pattern: (i, j) => {
        // The lattice bunches up at the sides, where the wall curves away.
        const around = Math.round(Math.asin(Math.max(-1, Math.min(1, (i - 9) / 9.5))) * 9)
        if ((around + j + 120) % 12 === 0 || (around - j + 120) % 12 === 0) return glass[0]
        if (j % 2 && i % 2 && hash(i, j + 5) < c.lit * .8) return LAMP
        return i > 13 ? glass[2] : i > 9 && j % 2 ? glass[2] : glass[1]
      },
    })
    // Telus Sky: stacked boxes that twist as they climb
    tower(at(51), 14, 54, glass, {
      shape: j => [Math.max(0, 5 - j * .11) + (j >> 2) % 2, 14 - Math.max(0, 2 - j * .06)],
      pattern: (i, j) => ((i >> 1) + (j >> 1)) % 2 ? (hash(i >> 1, (j >> 1) + 9) < c.lit * .7 ? LAMP : glass[0]) : glass[i > 9 ? 2 : 1],
    })
    drawCalgaryTower(at(1))
    if (dome < Infinity) drawSaddledome(dome)
  }

  function drawCalgaryTower(x) {
    const red = mode === 'day' || mode === 'dawn' ? POST : '#a83a3c'
    const [light, mid, dark] = c.stone
    // The shaft flares where it meets the ground and the pod
    for (let j = 0; j < 42; j++) {
      const flare = j < 4 ? 1 : 0
      px(x + 1 - flare, base - 1 - j, light, 1 + flare)
      px(x + 2, base - 1 - j, mid, 2)
      px(x + 4, base - 1 - j, dark, 1 + flare)
    }
    ;[[0, 6, mid], [-1, 8, light], [-3, 12, red], [-4, 14, c.lit ? LAMP : c.glass[2]], [-4, 14, light],
      [-4, 14, red], [-3, 12, red], [-1, 8, mid], [0, 6, red], [1, 4, red]]
      .forEach(([dx, width, colour], n) => {
        px(x + dx, base - 42 - n, colour, width)
        if (n > 0 && n < 8) px(x + dx + width - 2, base - 42 - n, colour === red ? '#a83430' : dark, 2)
      })
    px(x + 2, base - 55, mid, 2, 4)
    px(x + 2, base - 60, light, 1, 5)
    px(x + 2, base - 61, POST)
  }

  // The Saddledome: a dipped roof slung between two high ends
  function drawSaddledome(x) {
    const [light, mid, dark] = c.stone
    for (let i = 0; i < 38; i++) {
      const u = (i - 18.5) / 19
      const roof = Math.round(8 + 6 * u * u)
      const foot = Math.round(Math.max(0, 9 * (Math.abs(u) - .62)))
      px(x + i, base - roof, light, 1, 1)
      px(x + i, base - roof + 1, i % 3 ? mid : light, 1, 2)
      px(x + i, base - roof + 3, dark, 1, Math.max(0, roof - 3 - foot))
      if (i % 3 === 0) px(x + i, base - roof + 3, mid, 1, Math.max(0, roof - 3 - foot))
      else if (c.lit && foot === 0) px(x + i, base - 3, LAMP)
    }
  }

  // Trees, the riverside path and a stone wall, along the water downtown
  function drawFarBank() {
    px(0, base, c.hills[1], w, 3)
    px(0, base + 3, c.stone[1], w)
    px(0, base + 4, c.stone[2], w)
    for (let x = 0; x < w; x += 5) px(x, base + 3, c.stone[2])
  }

  /* ── The Bow ───────────────────────────────────────────────────────────── */

  function drawRiver() {
    px(0, river.top, c.river[0], w, river.bottom - river.top + 8)
    // The skyline, upside down and stretched, broken up by the current
    const seen = city.getImageData(0, 0, w, base).data
    const lamp = [1, 3, 5].map(i => parseInt(LAMP.slice(i, i + 2), 16))
    for (let d = 1; d < river.bottom - river.top; d++) {
      if (d % 5 === 4) continue
      const y = river.top + d
      const up = base - 1 - Math.floor(d * 2.7)
      const sway = Math.round(Math.sin(d * 1.3) * (.6 + d * .07))
      for (let x = 0; x < w; x++) {
        const from = x + sway
        if (from < 0 || from >= w) continue
        const o = 4 * (up * w + from)
        if (!seen[o + 3]) continue
        const light = lamp.every((v, i) => Math.abs(seen[o + i] - v) < 6)
        px(x, y, light && hash(x, d) > .45 ? LAMP : c.water)
      }
    }
    px(0, river.top, c.tree[1], w)
  }

  // Where the near bank starts, at each x. On the left it stands up into a
  // headland, so the bridge can leave it almost level.
  function shore(x) {
    const t = Math.max(0, Math.min(1, (x - bridge.left - 3) / 30))
    const head = 17 * (1 - t * t * (3 - 2 * t))
    return river.bottom + Math.round(1.6 * Math.sin(x * .043 + .6) + Math.sin(x * .13 + 1) - head)
  }

  function drawNearBank() {
    for (let x = 0; x < w; x++) {
      const top = shore(x)
      px(x, top, c.bank, 1, h - top)
      px(x, top, hash(x >> 1, 61) > .4 ? c.stone[2] : c.bank) // river stones
      if (hash(x, 62) > .62) px(x, top + 1, c.hills[0])
      for (let n = 0; n < 2; n++) {
        const y = top + 3 + Math.floor(hash(x, 63 + n) * 15)
        if (hash(x, 66 + n) > .74) px(x, y, c.hills[0], 1, 1)
        if (hash(x, 68 + n) > .8) px(x, y + 2, c.tree[0], 1, 1)
      }
      // The path, from the bridge along the bank
      const path = trail(x)
      if (path) {
        px(x, path, c.stone[1], 1, 2)
        if (hash(x >> 1, 69) > .5) px(x, path + 1, c.stone[2])
      }
      // The bank gives way to space, where the footer sits.
      for (let y = river.bottom + 17; y < h; y++) {
        if ((y - river.bottom - 17) / 9 > threshold(x, y)) px(x, y, SPACE)
      }
    }
  }
  function trail(x) {
    const from = bridge.left - 1
    if (x < from) return 0
    const t = Math.min(1, (x - from) / 42)
    return Math.round(shore(bridge.left) + 5 + 22 * t * t * (3 - 2 * t) + 1.4 * Math.sin((x - from) * .05) * t)
  }

  /*
   * The Peace Bridge, from photographs: an oval tube of red steel, level and the
   * same size all the way along, with nothing standing in the river. Two sets of
   * ribbons wind around it and cross in big X's, silver glass covers the top, and
   * pale railings run along the path. The ends are cut on a slant, so two thick
   * arms sweep down from the roof to white footings on each bank.
   *
   * It is worked out in three dimensions and drawn as pixels, without
   * perspective: s runs along it, a runs around it.
   */
  function drawBridge() {
    const { left, length } = bridge
    const dim = mode === 'night' || mode === 'dusk'
    const steel = dim ? ['#d9544a', '#b93a3a', '#8f2c38', '#5f2234'] : ['#e8604c', '#cf3f38', '#a82f32', '#7a2430']
    const [light, mid, dark] = c.stone
    const rail = c.lit ? '#fbe3ae' : light

    const foot = shore(left) + 1 // the path, where it leaves the near bank
    const rise = foot - (base + 3)
    const size = 2.25 // pixels in a unit
    const wide = 4
    const high = 3
    const deck = 1.5 // the path's height inside the tube
    const cut = 15 / length // how far the slanted ends reach

    const spot = (s, out, up) => [
      left + s * length + out * size * .5,
      foot - s * rise + out * size * .24 - (up - deck) * size,
    ]
    const wall = (s, a) => spot(s, wide * Math.cos(a), high + high * Math.sin(a))
    const facing = a => Math.cos(a) / wide * .87 + Math.sin(a) / high * .25 > 0
    // How far in from the end the tube starts: nothing at the path, most at the roof
    const start = up => up > -.5 ? cut * (up + .5) / 1.5 : cut * (-.5 - up)

    const paint = new Map()
    const cover = new Map()
    const dot = (x, y, colour) => paint.set(Math.round(y) * w + Math.round(x), colour)
    const steps = length * 5
    const turns = Math.round(length / 11) / 2
    const ribbon = (s, a) => [1, -1].some(way => {
      const turn = (a / Math.PI + way * s * turns * 2)
      return Math.abs(turn - Math.round(turn)) < .105
    })
    const sweep = visit => {
      for (let i = steps; i >= 0; i--) {
        const s = i / steps
        for (let j = 0; j < 180; j++) {
          const a = j / 90 * Math.PI
          const up = Math.sin(a)
          const inside = Math.min(s, 1 - s) - start(up)
          if (inside >= 0) visit(s, a, up, inside * length)
        }
      }
    }

    // Its shade on the water
    for (let x = left + 12; x < left + length - 4; x++) {
      const s = (x - left) / length
      const y = Math.round(foot - s * rise + 9 - 3 * s)
      for (let j = 0; j < 4; j++) if (y + j < shore(x) - 1 && (y + j) % 3) px(x, y + j, c.water)
    }

    // The far wall, seen through the open ends; the path; then the near wall
    sweep((s, a, up, inside) => {
      if (facing(a)) return
      const [x, y] = wall(s, a)
      dot(x, y, inside < 2.4 ? steel[2] : ribbon(s, a) ? steel[3] : up > .3 ? c.glass[2] : up > -.5 ? rail : steel[3])
    })
    for (let i = steps; i >= 0; i--) {
      for (let out = -wide * .8; out <= wide * .8; out += .15) dot(...spot(i / steps, out, deck), mid)
    }
    sweep((s, a, up, inside) => {
      if (!facing(a)) return
      const [x, y] = wall(s, a)
      const arm = inside < 3.2 && up > -.6
      const pane = !arm && up > -.2 && !ribbon(s, a)
      const colour = arm ? steel[up > .2 ? 0 : 1]
        : up < -.8 ? steel[3]
          : up < -.55 ? steel[2]
            : ribbon(s, a) ? steel[up > .6 ? 0 : 1]
              : up > .72 ? c.glass[0]
                : up > .2 ? c.glass[1]
                  : up > -.2 ? c.glass[2] : rail
      const n = Math.round(y) * w + Math.round(x)
      paint.set(n, colour)
      if (pane) cover.delete(n)
      else cover.set(n, colour)
    })

    // White footings, one on each bank
    const footing = (x, y, width) => {
      px(x, y, dim ? mid : '#f4f5f2', width)
      px(x, y + 1, light, width, 2)
      px(x + 1, y + 3, mid, width - 2, 2)
      px(x + width - 3, y + 1, dark, 3, 3)
    }
    footing(left - 9, foot, 15)
    footing(left + length - 4, base + 3, 11)
    paint.forEach((colour, n) => px(n % w, Math.floor(n / w), colour))
    pen = ribs
    cover.forEach((colour, n) => px(n % w, Math.floor(n / w), colour))
    pen = near
  }

  function spruce(x, y, size) {
    for (let j = 0; j < size; j++) {
      const half = Math.floor((j % 4) * .8 + j * .2)
      px(x - half, y - size + j, c.tree[0], half + 1)
      px(x + 1, y - size + j, c.tree[1], half)
      if (j % 4 === 3) px(x - half, y - size + j, c.hills[1], Math.min(2, half))
    }
    px(x, y, c.tree[1], 1, 2)
  }

  function aspen(x, y, size) {
    px(x, y - size + 3, c.stone[0], 1, size - 2)
    const wide = Math.max(2, Math.round(size * .28))
    for (let j = 0; j < size - 3; j++) {
      const half = Math.round(wide * Math.sin(Math.PI * (j + 1) / (size - 2)) + .3)
      for (let i = -half; i <= half; i++) {
        if (hash(x + i, y + j) > .97) continue
        px(x + i, y - size + j, i < 0 || j < 2 ? c.hills[0] : c.tree[0])
      }
    }
  }

  function drawFarTrees() {
    // Small trees across the water, in front of the train
    for (let n = 0; n < w / 4; n++) {
      const x = Math.floor(hash(n, 171) * w)
      const landing = bridge.left + bridge.length
      if (Math.abs(x - landing) < 8) continue
      const size = 2 + Math.floor(hash(n, 172) * 3)
      px(x, base + 2 - size, c.tree[0], 2, size)
      px(x + 2, base + 3 - size, c.tree[1], 1, size - 1)
      px(x - 1, base + 4 - size, c.tree[0], 1, size - 2)
    }
  }

  function shrub(x, y, size) {
    for (let j = 0; j < size; j++) {
      const half = Math.round(size * Math.sqrt(1 - ((size - j - 1) / size) ** 2))
      px(x - half, y - size + j, j < 2 ? c.hills[0] : c.tree[0], half)
      px(x, y - size + j, c.tree[j < 1 ? 0 : 1], half)
    }
  }

  function drawForeground() {
    // Trees at the edges frame the view and leave the bridge and river open
    const box = cx + Math.min(Math.floor(w * .3), 92)
    const trees = []
    for (let n = 0; n < w / 9; n++) {
      const x = Math.floor(hash(n, 71) * w)
      const onBridge = x > bridge.left - 9 && x < bridge.left + bridge.length + 6
      const open = Math.abs(x - cx) < 64 || Math.abs(x - box) < 13
      if (onBridge || open) continue
      trees.push([x, shore(x) + 2 + Math.floor(hash(n, 72) * 9), hash(n, 73), hash(n, 74)])
    }
    // A small stand on the headland, behind the bridge's landing
    if (bridge.left > 24) {
      for (const [back, down, size, kind] of [[25, 6, .8, 0], [18, 9, .3, 1], [12, 13, .5, 0]]) {
        trees.push([bridge.left - back, shore(bridge.left - back) + down, size, kind])
      }
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, size, kind]) =>
      kind > .68 ? aspen(x, y, 13 + Math.floor(size * 8)) : spruce(x, y, 12 + Math.floor(size * 14)))

    // Low brush in front of the path, clear of the geese
    pen = brush
    for (let n = 0; n < w / 13; n++) {
      const x = Math.floor(hash(n, 271) * w)
      const y = river.bottom + 13 + Math.floor(hash(n, 272) * 5)
      if (Math.abs(x - geese) > 24 && Math.abs(x - box) > 12) shrub(x, y, 2 + Math.floor(hash(n, 273) * 3))
    }
    pen = near

    const y = trail(box) - 11
    drawSprite(brush, 'mailbox', box, y)
    drawSprite(brush, 'writer', box - 9, y + 2)
  }

  /* ── Who is out ────────────────────────────────────────────────────────── */

  /*
   * One long walk: in along the near path, up to the bridge, over the river and
   * away along the far bank. It is a list of places, one for each moment, and
   * people get smaller and slower along it as they get further off.
   */
  function plan() {
    const { left, length } = bridge
    const foot = shore(left) + 1
    const route = []
    const go = (from, to, pace, place) => {
      const n = Math.ceil(Math.abs(to - from) / pace)
      for (let i = 0; i < n; i++) {
        const x = from + (to - from) * i / n
        route.push({ x, face: Math.sign(to - from), ...place(x, i / n) })
      }
    }
    go(w + 9, left + 32, 1, x => ({ y: trail(x) + 1, size: '', where: 'path' }))
    go(left + 32, left + 15, .75, x => ({ y: trail(x) + 1, size: 'mid', where: 'path' }))
    go(left + 15, left + 1, .55, x => ({ y: trail(x) + 1, size: 'small', where: 'path' }))
    go(left + 1, left - 4, .55, (x, t) => ({ y: trail(left) + 1 - t * (trail(left) - foot), size: 'small', where: 'bridge' }))
    go(left - 4, left + length + 1, .55, x => ({ y: foot - Math.max(0, x - left) / length * (foot - base - 3), size: 'small', where: 'bridge' }))
    go(left + length + 1, w + 3, .45, () => ({ y: base + 3, size: 'far', where: 'far' }))

    const jackets = [LAMP, CLOUD[3], '#e79ac0', '#9fd8c4', '#f2a65a']
    const skin = ['#f0c39a', '#d9a07c', '#a56b4b', '#80503a']
    const hair = ['#5d3a2e', '#2c2028', '#c98d4b', '#8a8f98']
    const pick = (list, n, seed) => list[Math.floor(hash(n, seed) * list.length)]
    const people = []
    const count = Math.max(4, Math.round(route.length / (mode === 'night' ? 150 : 90)))
    for (let n = 0; n < count; n++) {
      const rides = n % 5 === 1 || n % 5 === 3
      people.push({
        kind: rides ? 'ride' : 'walk',
        pace: rides ? .95 + hash(n, 301) * .25 : .3 + hash(n, 301) * .1,
        way: hash(n, 302) > .5 ? 1 : -1,
        start: (n + hash(n, 303) * .6) / count * route.length,
        colours: {
          j: pick(jackets, n, 304), f: pick(skin, n, 305), h: pick(hair, n, 306), b: pick(jackets, n, 307),
          ...(c.lit && { l: '#fff3cf', k: rides ? c.stone[0] : SPACE }),
        },
      })
    }
    return { route, people }
  }

  /** Where everyone is at this step. */
  function outNow(step) {
    return people.map(({ kind, pace, way, start, colours }) => {
      const gone = step * pace
      const n = route.length
      const at = route[Math.floor(((start + way * gone) % n + n) % n)]
      const stride = { '': 2.4, mid: 2, small: 1.6, far: 1 }[at.size]
      return { ...at, kind, colours, face: at.face * way, lane: way > 0 ? 0 : 1, frame: Math.floor(gone / stride / (kind === 'ride' ? 1.6 : 1)) % 2 }
    })
  }
  function drawPerson(live, { kind, frame, size, x, y, lane, face, colours }) {
    const name = `${kind}${frame}${size}`
    const rows = SPRITES[name]
    drawSprite(live, name, Math.round(x - rows[0].length / 2), Math.round(y) - rows.length + 1 - (size === 'far' ? 0 : lane), colours, face < 0)
  }

  /*
   * Geese. Every so often each picks a new spot nearby and waddles over, then
   * grazes and looks about. Anyone who comes too close gets hissed at.
   */
  function drawGeese(live, step, passing) {
    for (const [n, home] of [[0, geese - 11], [1, geese + 8]]) {
      const beat = step + n * 37
      const turn = Math.floor(beat / 74)
      const spotAt = k => home + Math.round(hash(k, 311 + n) * 13 - 6)
      const [from, to] = [spotAt(turn - 1), spotAt(turn)]
      const since = beat % 74
      const walk = Math.abs(to - from) * 2.5
      let x = since < walk ? from + (to - from) * since / walk : to
      let right = since < walk ? to > from : hash(turn, 313 + n) > .5
      let pose = since < walk ? (Math.floor(since / 2) % 2 ? 'waddle' : 'goose')
        : hash(Math.floor(beat / 13), 315 + n) > .35 ? (Math.floor(beat / 3) % 3 ? 'grazing' : 'peck') : 'goose'
      const near = passing.find(p => p.where === 'path' && Math.abs(p.x - x - 3) < 13)
      if (near) {
        right = near.x > x + 3
        pose = 'hiss'
      }
      x = Math.round(x)
      drawSprite(live, pose, x, trail(home) + 6 + n - SPRITES[pose].length - (pose === 'peck' || pose === 'grazing' ? -1 : 0), {}, right)
    }
  }

  /* ── What moves ────────────────────────────────────────────────────────── */

  return function animate(live, step) {
    const dot = (x, y, colour, width = 1, height = 1) => {
      live.fillStyle = colour
      live.fillRect(Math.floor(x), Math.floor(y), width, height)
    }
    if (mode === 'day' || mode === 'dawn') {
      for (let n = 0; n < 1 + w / 110; n++) {
        const span = w + 60
        const left = (hash(n, 91) * span + step * (.05 + .03 * hash(n, 92))) % span - 30
        const y = horizon - 80 + Math.floor(hash(n, 93) * 34)
        const long = 14 + Math.floor(hash(n, 94) * 14)
        const [top, under] = mode === 'day' ? [CLOUD[3], CLOUD[2]] : ['#fde3d2', '#d9a9b6']
        dot(left + 5, y - 4, top, long - 14, 1)
        dot(left + 3, y - 3, top, long - 9, 1)
        dot(left + 2, y - 2, top, long - 5, 1)
        dot(left, y - 1, top, long, 1)
        dot(left + 1, y, under, long - 1, 1)
      }
    }
    live.drawImage(city.canvas, 0, 0)
    // Lights go off and on again
    lamps.forEach(([x, y, off], n) => hash(n, Math.floor(step / 40 + n * .37)) > .6 && dot(x, y, off))
    // The CTrain
    const x = (step * .9) % (w + 160) - 60
    for (let car = 0; car < 3; car++) {
      drawSprite(live, 'train', Math.floor(x) + car * 15, base - 2, { i: c.lit ? LAMP : c.glass[2] })
    }
    // Light on the river
    for (let n = 0; n < w / 4; n++) {
      if (hash(n, Math.floor(step / 7 + hash(n, 82) * 9)) < .4) continue
      const y = river.top + 2 + Math.floor(hash(n, 81) * (river.bottom - river.top - 4))
      const close = (y - river.top) / (river.bottom - river.top)
      const left = Math.floor(hash(n, 83) * w)
      const colour = hash(n, 84) > .86 ? c.river[2] : c.river[1]
      dot(left, y, colour, 2 + Math.floor(hash(n, 85) * 3 + close * 4))
    }
    const out = outNow(step)
    const show = where => out.filter(p => p.where === where).sort((a, b) => a.y - b.y).forEach(p => drawPerson(live, p))
    show('far')
    live.drawImage(near.canvas, 0, 0)
    show('bridge')
    live.drawImage(ribs.canvas, 0, 0)
    show('path')
    drawGeese(live, step, out)
    live.drawImage(brush.canvas, 0, 0)
  }
}
