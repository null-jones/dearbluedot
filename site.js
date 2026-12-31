import { createGlobe, loadLand, MARGIN } from './globe.js?v=aab9e711'
import { drawCalgary, drawStars, GROUND, skyNow } from './calgary.js?v=aab9e711'
import { SKIES, SPACE } from './palette.js?v=aab9e711'

const BEAT = 170 // ms: slow enough to see each frame
const $ = id => document.getElementById(id)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const asked = new URLSearchParams(location.search).get('sky')
const mode = () => (asked in SKIES ? asked : skyNow())
const unit = () => parseInt(getComputedStyle(document.documentElement).getPropertyValue('--px'))

/* ── The world behind the letter ─────────────────────────────────────────── */

const world = $('world')
const ctx = world.getContext('2d')
let still, animate, stars, painted

function paint() {
  const px = unit()
  world.width = world.height = 0 // so it can't hold the page open
  const w = Math.ceil(document.documentElement.clientWidth / px)
  const h = Math.ceil(document.body.offsetHeight / px)
  const top = document.body.getBoundingClientRect().top
  const cells = el => {
    const r = el.getBoundingClientRect()
    return { left: r.left / px - 3, right: r.right / px + 3, top: (r.top - top) / px - 3, bottom: (r.bottom - top) / px + 3 }
  }
  const view = cells($('view'))
  const horizon = Math.floor(view.bottom - GROUND)
  const skyTop = Math.floor(view.top - 2)

  still = new OffscreenCanvas(w, h)
  const s = still.getContext('2d')
  s.fillStyle = SPACE
  s.fillRect(0, 0, w, h)
  painted = mode()
  animate = drawCalgary(s, { w, h, skyTop, horizon, mode: painted })
  const words = [...document.querySelectorAll('[data-clear]')].map(cells)
  stars = drawStars(s, w, skyTop + (horizon - skyTop) * (painted === 'night' ? .62 : .2), words)

  world.width = w
  world.height = h
  world.style.width = `${w * px}px`
  world.style.height = `${h * px}px`
  frame()
}

function frame() {
  ctx.drawImage(still, 0, 0)
  stars.forEach(([x, y], n) => {
    if ((step + n * 7) % 34 > 2) return
    ctx.fillStyle = '#b0d4df'
    ctx.fillRect(x - 1, y, 3, 1)
    ctx.fillRect(x, y - 1, 1, 3)
  })
  animate(ctx, step)
}

/* ── The globe ───────────────────────────────────────────────────────────── */

const globe = $('globe')
let drawGlobe
let turn = -1.75 // over the Americas, Calgary in view
let held = false

function sizeGlobe(land) {
  const px = unit()
  const room = Math.min(560, document.documentElement.clientWidth - 40, innerHeight - 170)
  const size = Math.max(64, Math.floor(room / px / 2) * 2 - (px === 3 ? 0 : 8))
  drawGlobe = createGlobe(globe, land, size)
  globe.style.width = globe.style.height = `${(size + 2 * MARGIN) * px}px`
  drawGlobe(turn, step)
}

globe.addEventListener('pointerdown', e => {
  held = true
  globe.setPointerCapture(e.pointerId)
})
globe.addEventListener('pointermove', e => {
  if (!held || !drawGlobe) return
  turn -= e.movementX / globe.clientWidth * 2.6
  drawGlobe(turn, step)
})
for (const type of ['pointerup', 'pointercancel']) globe.addEventListener(type, () => { held = false })

/* ── The print: pixels first, then the photograph ────────────────────────── */

const FULL = 1280

async function develop() {
  const canvas = $('print')
  const p = canvas.getContext('2d')
  const photo = new Image()
  photo.src = 'assets/print.webp'
  await photo.decode()
  const small = new OffscreenCanvas(1, 1)
  const at = size => {
    small.width = small.height = size
    small.getContext('2d').drawImage(photo, 0, 0, size, size)
    p.imageSmoothingEnabled = false
    p.drawImage(small, 0, 0, FULL, FULL)
  }
  if (reduced.matches) return at(FULL)
  at(16)
  new IntersectionObserver(([entry], seen) => {
    if (!entry.isIntersecting) return
    seen.disconnect()
    ;[20, 32, 40, 64, 80, 128, 160, 320, FULL].forEach((size, n) => setTimeout(at, 500 + n * 230, size))
  }, { threshold: .6 }).observe(canvas)
}

/* ── Calgary, right now ──────────────────────────────────────────────────── */

function tellTime() {
  const time = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', hour: 'numeric', minute: '2-digit' }).format(new Date())
  const looks = { night: 'the lights are on', dawn: 'the sun is coming up', day: 'the sun is up', dusk: 'the sun is going down' }
  $('now').textContent = `It’s ${time} here and ${looks[skyNow()]}.`
  if (painted && painted !== mode()) paint()
}

/* ── Motion: one clock, one switch ───────────────────────────────────────── */

let step = 0
let timer
let paused = false
const button = $('motion')

function sync() {
  clearInterval(timer)
  button.hidden = reduced.matches
  if (paused || reduced.matches || document.hidden) return
  timer = setInterval(() => {
    step++
    if (still) frame()
    if (drawGlobe) {
      if (!held) turn -= .008
      if (globe.getBoundingClientRect().bottom > 0) drawGlobe(turn, step)
    }
  }, BEAT)
}
button.addEventListener('click', () => {
  paused = !paused
  button.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation')
  button.querySelector('path').setAttribute('d', paused ? 'M2 0h2v1h1v1h1v1h1v2H6v1H5v1H4v1H2z' : 'M1 1h2v6H1zM5 1h2v6H5z')
  sync()
})
reduced.addEventListener('change', sync)
document.addEventListener('visibilitychange', sync)

tellTime()
setInterval(tellTime, 20_000)
develop()
sync()
document.fonts.ready.then(async () => {
  const land = await loadLand('assets/land.png')
  sizeGlobe(land)
  paint()
  let width = innerWidth
  let due
  new ResizeObserver(() => {
    clearTimeout(due)
    due = setTimeout(() => {
      if (innerWidth !== width) {
        width = innerWidth
        sizeGlobe(land)
      }
      paint()
    }, 120)
  }).observe(document.querySelector('main'))
})
