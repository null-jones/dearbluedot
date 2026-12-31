// Calgary in pixels: the Rockies, downtown, the Peace Bridge and a mailbox.
import { CLOUD, LAMP, POST, SKIES, SPACE } from './palette.js'
import { drawSprite } from './sprites.js'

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
 * Paint the view. `skyTop` to `horizon` is sky, then city, river and bank down
 * to `h`. Returns a function that draws the moving parts over it.
 */
export function drawCalgary(ctx, { w, h, skyTop, horizon, mode }) {
  const c = SKIES[mode]
  const cx = Math.floor(w / 2)
  const px = (x, y, colour, width = 1, height = 1) => {
    ctx.fillStyle = colour
    ctx.fillRect(Math.round(x), Math.round(y), width, height)
  }

  // Sky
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
  drawMountains()
  drawHills()

  const base = horizon + 4
  const lamps = []
  px(0, base - 3, c.hills[1], w, 4)
  drawCity()
  const river = { top: base + 1, bottom: base + 17 }
  px(0, river.top, c.river[0], w, river.bottom - river.top + 4)
  px(0, river.top, c.tree[1], w)
  drawBank()
  drawBridge(cx - Math.min(w * .36, 118) - 8, river.top + 4)
  drawSprite(ctx, 'mailbox', cx + Math.min(Math.floor(w * .3), 96), river.bottom - 2)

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

  function drawMountains() {
    const peaks = []
    for (let x = -10, n = 0; x < w + 20; n++) {
      peaks.push({ x, top: horizon - 20 - Math.floor(hash(n, 11) * 21), slope: .72 + hash(n, 12) * .5 })
      x += 11 + Math.floor(hash(n, 13) * 15)
    }
    for (let x = 0; x < w; x++) {
      let owner, top = Infinity
      for (const p of peaks) {
        const y = p.top + Math.abs(x - p.x) * p.slope + 1.5 * hash(x >> 1, p.x)
        if (y < top) { top = y; owner = p }
      }
      for (let y = Math.floor(top); y < horizon; y++) {
        const below = y - owner.top
        const ridge = owner.x + 3 * Math.sin(below * .45 + owner.x) + below * .16
        const side = x < ridge ? 0 : 1
        const snowline = 9 + 5 * hash(x, owner.x) + (side ? -3 : 2)
        const gully = hash(x >> 1, (y >> 2) + owner.x) > .72
        px(x, y, below < snowline && !(gully && below > 4) ? c.snow[side] : c.peak[side])
      }
    }
  }

  function drawHills() {
    ;[[13, .021, 4, 0], [8, .034, 3, 1]].forEach(([up, f, amp, shade], n) => {
      for (let x = 0; x < w; x++) {
        const top = Math.floor(horizon - up - amp * Math.sin(x * f + n * 2.4) - amp * .5 * Math.sin(x * f * 2.7))
        px(x, top, c.hills[shade], 1, horizon + 4 - top)
        if (hash(x, n + 40) > .74) px(x, top - 1, c.hills[shade], 1, 1)
      }
    })
  }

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
    // The rest of town, thinning out toward the edges.
    const reach = Math.min(w / 2, 150)
    for (let x = cx - reach, n = 0; x < cx + reach; n++) {
      const width = 6 + Math.floor(hash(n, 21) * 6)
      const near = 1 - Math.abs(x + 4 - cx) / reach
      const height = 5 + Math.floor(near * 25 * (.55 + hash(n, 22) * .6))
      tower(x, width, height, hash(n, 23) > .5 ? glass : stone)
      x += width + (hash(n, 24) > .7 - near * .5 ? 0 : 3)
    }
    const at = n => cx + n
    // Bankers Hall: twins, one crown square to the other
    for (const [x, height] of [[-34, 46], [-24, 49]]) {
      tower(at(x), 9, height, stone, { shape: j => j < 2 ? [3, 6] : j < 4 ? [2, 7] : j < 7 ? [1, 8] : [0, 9] })
      px(at(x) + 2, base - height + 4, LAMP, 5)
    }
    // Eighth Avenue Place: a cut-glass top
    tower(at(-48), 11, 50, glass, { shape: j => [Math.max(0, 6 - j), 11] })
    // Suncor Energy Centre
    tower(at(-60), 10, 45, stone, { shape: j => [0, Math.min(10, 4 + j)] })
    // Brookfield Place: tallest, with soft corners
    tower(at(14), 13, 63, glass, { shape: j => j < 1 ? [2, 11] : j < 3 ? [1, 12] : [0, 13], windows: 3 })
    // The Bow: a crescent under a lattice
    tower(at(29), 18, 59, glass, {
      shape: j => [Math.max(0, 3 - j * .7), 18 - Math.max(0, 2 - j)],
      pattern: (i, j) => (i + j) % 12 === 0 || (i - j + 120) % 12 === 0 ? glass[0]
        : i > 6 && i < 11 ? glass[2]
          : j % 2 && i % 2 && hash(i, j + 5) < c.lit * .8 ? LAMP : undefined,
    })
    // Telus Sky: a slim twist of stacked pixels
    tower(at(50), 13, 55, glass, {
      shape: j => [Math.max(0, 4 - j * .09) + (j >> 2) % 2, 13 - Math.max(0, 2 - j * .05)],
      pattern: (i, j) => ((i >> 1) + (j >> 1)) % 2 ? (hash(i >> 1, (j >> 1) + 9) < c.lit * .7 ? LAMP : glass[0]) : glass[1],
    })
    drawCalgaryTower(at(2))
    if (w > 190) drawSaddledome(at(76))
  }

  function drawCalgaryTower(x) {
    const red = mode === 'day' || mode === 'dawn' ? POST : '#a83a3c'
    const [light, mid, dark] = c.stone
    px(x + 1, base - 40, light, 1, 40)
    px(x + 2, base - 40, mid, 2, 40)
    px(x + 4, base - 40, dark, 1, 40)
    px(x, base - 5, mid, 6, 5)
    ;[[-1, 8, mid], [-3, 12, light], [-4, 14, red], [-4, 14, c.lit ? LAMP : c.glass[2]], [-3, 12, red], [-1, 8, light], [0, 6, red], [1, 4, mid]]
      .forEach(([dx, width, colour], n) => px(x + dx, base - 41 - n, colour, width))
    px(x + 2, base - 53, dark, 2, 5)
    px(x + 2, base - 57, light, 1, 4)
    px(x + 2, base - 58, POST, 1, 1)
  }

  function drawSaddledome(x) {
    const [light, mid, dark] = c.stone
    for (let i = 0; i < 34; i++) {
      const u = (i - 16.5) / 17
      const roof = Math.round(8 + 5 * u * u)
      const foot = Math.round(Math.max(0, 6 * (u * u - .55)))
      px(x + i, base - roof, light, 1, 2)
      px(x + i, base - roof + 2, i % 4 === 0 ? dark : mid, 1, roof - 2 - foot)
      if (c.lit && i % 3 === 1 && foot === 0) px(x + i, base - 3, LAMP)
    }
  }

  function spruce(x, y, size) {
    for (let j = 0; j < size; j++) {
      const half = Math.floor((j % 4) * .8 + j * .22)
      px(x - half, y - size + j, c.tree[0], half + 1)
      px(x + 1, y - size + j, c.tree[1], half)
    }
    px(x, y, c.tree[1], 1, 2)
  }

  function drawBank() {
    for (let x = 0; x < w; x++) {
      const top = river.bottom + Math.round(1.6 * Math.sin(x * .05) + 1.2 * Math.sin(x * .13 + 1))
      px(x, top, c.bank, 1, h - top)
      if (hash(x, 61) > .5) px(x, top - 1, c.bank)
      if (hash(x, 62) > .8) px(x, top + 2 + Math.floor(hash(x, 63) * 9), c.hills[0])
      // The bank gives way to ink, where the footer sits.
      for (let y = river.bottom + 8; y < h; y++) {
        if ((y - river.bottom - 8) / 8 > threshold(x, y)) px(x, y, SPACE)
      }
    }
    for (let n = 0; n < w / 11; n++) {
      const x = Math.floor(hash(n, 71) * w)
      const middle = Math.abs(x - cx) < Math.min(w * .3, 100)
      if (!middle || n % 7 === 0) spruce(x, river.bottom + 2 + Math.floor(hash(n, 72) * 6), 9 + Math.floor(hash(n, 73) * (middle ? 4 : 13)))
    }
  }

  // The Peace Bridge: a red helix over the Bow
  function drawBridge(x, y) {
    const red = mode === 'night' || mode === 'dusk' ? '#b63c3a' : POST
    const width = 62
    for (let i = 0; i < width; i++) {
      const end = Math.min(i, width - 1 - i)
      const top = end < 3 ? 3 - end : 0
      px(x + i, y + top, red)
      px(x + i, y + 8 - Math.min(top, 1), red)
      if (end > 1) {
        const k = i % 8
        px(x + i, y + 1 + Math.abs(k - 4) * 1.6, red)
        if (c.lit) px(x + i, y + 6, i % 2 ? LAMP : c.tree[1])
      }
    }
    px(x - 5, y + 7, c.tree[1], 6, 2)
    px(x + width - 1, y + 7, c.tree[1], 6, 2)
  }

  return function animate(live, step) {
    const dot = (x, y, colour, width = 1, height = 1) => {
      live.fillStyle = colour
      live.fillRect(Math.floor(x), Math.floor(y), width, height)
    }
    // Lights go off and on again
    lamps.forEach(([x, y, off], n) => hash(n, Math.floor(step / 40 + n * .37)) > .6 && dot(x, y, off))
    // The CTrain
    const run = w + 160
    const x = (step * .9) % run - 60
    for (let car = 0; car < 3; car++) {
      drawSprite(live, 'train', Math.floor(x) + car * 15, base - 3, { i: c.lit ? LAMP : c.glass[2] })
    }
    // Light on the river
    for (let n = 0; n < w / 5; n++) {
      const y = river.top + 2 + Math.floor(hash(n, 81) * (river.bottom - river.top - 5))
      const beat = Math.floor(step / 7 + hash(n, 82) * 9)
      if (hash(n, beat) < .35) continue
      const left = Math.floor(hash(n, 83) * w)
      const colour = hash(n, 84) > .86 && Math.abs(left - cx) < 80 ? c.river[2] : c.river[1]
      const row = river.top + 4
      const bridge = cx - Math.min(w * .36, 118) - 8
      if (y >= row && y < row + 9 && left > bridge - 8 && left < bridge + 68) continue
      dot(left, y, colour, 2 + Math.floor(hash(n, 85) * 5))
    }
    if (mode === 'day' || mode === 'dawn') {
      for (let n = 0; n < 1 + w / 130; n++) {
        const span = w + 60
        const left = (hash(n, 91) * span + step * (.05 + .03 * hash(n, 92))) % span - 30
        const y = horizon - 78 + Math.floor(hash(n, 93) * 26)
        const long = 14 + Math.floor(hash(n, 94) * 12)
        const [top, under] = mode === 'day' ? [CLOUD[3], CLOUD[2]] : ['#fde3d2', '#d9a9b6']
        dot(left + 4, y - 3, top, long - 11, 1)
        dot(left + 2, y - 2, top, long - 6, 1)
        dot(left, y - 1, top, long, 1)
        dot(left + 1, y, under, long - 1, 1)
      }
    }
  }
}
