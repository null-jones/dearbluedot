import { drawCalgary, drawStars, GROUND } from '../calgary.js?v=bc1c4625'
import { CLOUD, INK, LAMP, LAND, OCEAN, POST, SPACE } from '../palette.js?v=bc1c4625'
import { drawSprite, SPRITES } from '../sprites.js?v=bc1c4625'

const PX = 4
const $ = s => document.querySelector(s)
const size = (canvas, w, h, px = PX) => {
  canvas.width = w
  canvas.height = h
  canvas.style.width = `${w * px}px`
  canvas.style.height = `${h * px}px`
  return canvas.getContext('2d')
}

/* Colour */
const RAMPS = {
  Space: [['Space', SPACE], ['Ink', INK]],
  Ocean: OCEAN.map((c, n) => [`Ocean ${n + 1}`, c]),
  Land: LAND.map((c, n) => [`Land ${n + 1}`, c]),
  Cloud: CLOUD.map((c, n) => [`Cloud ${n + 1}`, c]),
  Lights: [['Lamp', LAMP], ['Post red', POST]],
}
const luminance = hex => [1, 3, 5]
  .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0)
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + .05) / (lo + .05)
}
for (const [title, colours] of Object.entries(RAMPS)) {
  const ramp = document.createElement('div')
  ramp.className = 'ramp'
  const heading = document.createElement('h3')
  heading.textContent = title
  ramp.append(heading)
  for (const [name, hex] of colours) {
    const swatch = document.createElement('button')
    swatch.type = 'button'
    swatch.className = 'swatch'
    swatch.style.background = hex
    swatch.classList.toggle('on-dark', contrast(hex, CLOUD[3]) > contrast(hex, INK))
    swatch.append(name, document.createElement('br'), hex)
    swatch.addEventListener('click', async () => {
      let done = true
      await navigator.clipboard.writeText(hex).catch(() => { done = false })
      $('#copied').textContent = done ? `Copied ${name}, ${hex}.` : `${name} is ${hex}.`
    })
    ramp.append(swatch)
  }
  $('#ramps').append(ramp)
}

/* Cast */
for (const [name, label] of Object.entries({ satellite: 'Satellite', letter: 'Letter', mailbox: 'Mailbox', writer: 'Writer', goose: 'Goose', walk0: 'Walker', ride0: 'Cyclist', train: 'CTrain', moon: 'Moon' })) {
  const figure = document.createElement('figure')
  const canvas = document.createElement('canvas')
  drawSprite(size(canvas, SPRITES[name][0].length, SPRITES[name].length, 8), name, 0, 0, name === 'train' ? { i: LAMP } : {})
  const caption = document.createElement('figcaption')
  caption.textContent = label
  figure.append(canvas, caption)
  $('#sprites').append(figure)
}

/* Rules, each a 72 × 24 drawing */
const RULES = {
  size(c) {
    drawSprite(c, 'mailbox', 10, 6)
    drawSprite(c, 'moon', 34, 8)
    drawSprite(c, 'satellite', 54, 10)
  },
  light(c) {
    for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) {
      const x = (i + .5) / 10 - 1, y = 1 - (j + .5) / 10, z = Math.sqrt(1 - x * x - y * y)
      if (!(z > 0)) continue
      c.fillStyle = OCEAN[Math.max(0, Math.min(4, Math.floor((-.52 * x + .46 * y + .73 * z) * 3.8 + .6)))]
      c.fillRect(12 + i, 2 + j, 1, 1)
    }
    for (const [x, y, w, h, colour] of [[44, 3, 18, 18, '#c58b55'], [44, 3, 18, 1, '#e0ae76'], [44, 3, 1, 18, '#e0ae76'], [61, 3, 1, 18, '#8d5a35'], [44, 20, 18, 1, '#8d5a35'], [48, 7, 10, 10, CLOUD[3]]]) {
      c.fillStyle = colour
      c.fillRect(x, y, w, h)
    }
  },
  dither(c) {
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
    const steps = [INK, OCEAN[1], OCEAN[3], CLOUD[1]]
    for (let y = 0; y < 24; y++) for (let x = 0; x < 72; x++) {
      const t = x / 72 * 3
      const n = Math.floor(t)
      c.fillStyle = steps[t - n > (bayer[(y & 3) * 4 + (x & 3)] + .5) / 16 ? n + 1 : n]
      c.fillRect(x, y, 1, 1)
    }
  },
  corner(c) {
    c.fillStyle = CLOUD[3]
    c.fillRect(17, 6, 38, 12)
    c.fillRect(16, 7, 40, 10)
    c.fillStyle = CLOUD[2]
    c.fillRect(17, 17, 38, 1)
    c.fillRect(16, 16, 40, 1)
    c.fillStyle = INK
    c.fillRect(27, 11, 14, 1)
    ;[[38, 9], [39, 10], [40, 11], [39, 12], [38, 13]].forEach(([x, y]) => c.fillRect(x, y, 2, 1))
  },
  move(c, step) {
    c.fillStyle = OCEAN[0]
    for (let x = 0; x < 72; x += 4) c.fillRect(x, 17, 2, 1)
    drawSprite(c, 'train', step % 90 - 16, 13, { i: LAMP })
  },
}
const rules = Object.entries(RULES).map(([name, draw]) => {
  const c = size($(`[data-rule=${name}]`), 72, 24)
  return step => {
    c.fillStyle = INK
    c.fillRect(0, 0, 72, 24)
    draw(c, step)
  }
})
const photo = new Image()
photo.onload = () => {
  const canvas = $('[data-rule=photo]')
  canvas.width = 576
  canvas.height = 192
  canvas.style.cssText = 'width:288px;height:96px;image-rendering:auto'
  const c = canvas.getContext('2d')
  c.fillStyle = '#000'
  c.fillRect(0, 0, 576, 192)
  c.drawImage(photo, 200, 8, 176, 176)
}
photo.src = '../assets/earth.webp'

/* Skies */
const scenes = [...document.querySelectorAll('[data-sky]')].map(canvas => ({ canvas, mode: canvas.dataset.sky }))
function paint() {
  for (const scene of scenes) {
    const px = innerWidth <= 760 ? 2 : 3
    const w = Math.ceil(scene.canvas.parentElement.clientWidth / px)
    const h = 124 + GROUND
    scene.live = size(scene.canvas, w, h, px)
    scene.still = new OffscreenCanvas(w, h)
    const s = scene.still.getContext('2d')
    s.fillStyle = SPACE
    s.fillRect(0, 0, w, h)
    scene.animate = drawCalgary(s, { w, h, skyTop: 4, horizon: 124, mode: scene.mode })
    if (scene.mode === 'night') drawStars(s, w, 84)
  }
  draw()
}
let step = 20
function draw() {
  rules.forEach(rule => rule(step))
  for (const { live, still, animate } of scenes) {
    live.drawImage(still, 0, 0)
    animate(live, step)
  }
}
let width
new ResizeObserver(() => {
  if (width === innerWidth) return
  width = innerWidth
  paint()
}).observe(document.body)
width = innerWidth
paint()

/* One switch */
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const button = $('#motion')
let paused = false
let timer
function sync() {
  clearInterval(timer)
  button.hidden = reduced.matches
  if (paused || reduced.matches || document.hidden) return
  timer = setInterval(() => { step++; draw() }, 170)
}
button.addEventListener('click', () => {
  paused = !paused
  button.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation')
  button.querySelector('path').setAttribute('d', paused ? 'M2 0h2v1h1v1h1v1h1v2H6v1H5v1H4v1H2z' : 'M1 1h2v6H1zM5 1h2v6H5z')
  sync()
})
reduced.addEventListener('change', sync)
document.addEventListener('visibilitychange', sync)
sync()
