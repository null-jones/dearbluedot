// The turning Earth. Coastlines come from a NASA Blue Marble land mask; the
// drawing began life at the foot of littlebluemarble.com.
import { CLOUD, LAMP, LAND, OCEAN } from './palette.js?v=2b36f436'
import { drawSprite } from './sprites.js?v=2b36f436'

const TAU = Math.PI * 2
const RAD = Math.PI / 180
const TILT = 16 * RAD
const SIN = Math.sin(TILT)
const COS = Math.cos(TILT)
const HOME = { lat: 51.05 * RAD, lon: -114.07 * RAD }
export const MARGIN = 14

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const SHADES = { ocean: OCEAN.map(rgb), land: LAND.map(rgb), cloud: CLOUD.map(rgb) }

export async function loadLand(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  const { naturalWidth: w, naturalHeight: h } = image
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, w, h).data
  return (lon, lat) => {
    const x = Math.floor((((lon / TAU + .5) % 1) + 1) % 1 * w)
    const y = Math.min(h - 1, Math.floor((.5 - lat / Math.PI) * h))
    return data[4 * (y * w + x)] > 115
  }
}

/** Every pixel of a sphere `size` pixels wide, with where on Earth it looks. */
function project(size) {
  const points = []
  for (let j = 0; j < size; j++) {
    const y = 1 - (2 * j + 1) / size
    for (let i = 0; i < size; i++) {
      const x = (2 * i + 1) / size - 1
      const depth = 1 - x * x - y * y
      if (depth <= 0) continue
      const z = Math.sqrt(depth)
      const light = -.52 * x + .46 * y + .73 * z
      points.push({
        i, j, z, light,
        lat: Math.asin(y * COS + z * SIN),
        lon: Math.atan2(x, z * COS - y * SIN),
        shade: Math.max(0, Math.min(4, Math.floor(light * 3.8 + .6))),
      })
    }
  }
  return points
}

export function createGlobe(canvas, land, size, { satellite = true, home = true } = {}) {
  const side = size + 2 * MARGIN
  canvas.width = canvas.height = side
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(side, side)
  const points = project(size)

  function drawSatellite(step, front) {
    const angle = step * .035
    if ((Math.sin(angle) > 0) !== front) return
    const u = Math.cos(angle) * (size / 2 + 9)
    const v = Math.sin(angle) * size * .16
    const x = Math.round(side / 2 + u * .94 - v * .34) - 3
    const y = Math.round(side / 2 + u * .34 + v * .94) - 1
    drawSprite(ctx, 'satellite', x, y)
  }

  function drawHome(turn, step) {
    const lon = HOME.lon - turn
    const up = Math.sin(HOME.lat)
    const out = Math.cos(HOME.lat) * Math.cos(lon)
    if (up * SIN + out * COS < .12) return
    const x = Math.floor(MARGIN + (1 + Math.cos(HOME.lat) * Math.sin(lon)) / 2 * size)
    const y = Math.floor(MARGIN + (1 - (up * COS - out * SIN)) / 2 * size)
    ctx.fillStyle = LAMP
    ctx.fillRect(x, y, 1, 1)
    if (step % 12 < 6) {
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
    }
  }

  // `turn` is the longitude we are over. Earth turns eastward, so left alone
  // it falls: the coast slides from left to right.
  return (turn, step) => {
    image.data.fill(0)
    for (const { i, j, z, lat, lon, light, shade } of points) {
      const l = lon + turn
      const a = l + turn * .14
      const cloud = Math.sin(24 * lat + 2 * Math.sin(4 * a + 3 * lat) + Math.cos(9 * a - 2 * lat))
        + .5 * Math.cos(7 * a + 8 * lat) + .25 * Math.sin(17 * a - 23 * lat)
      const [r, g, b] = Math.abs(lat) > 1.34 || cloud > 1.25
        ? SHADES.cloud[light > .62 ? 3 : light > .25 ? 2 : 0]
        : z < .26 && light > .08 ? SHADES.cloud[1]
          : land(l, lat) ? SHADES.land[shade] : SHADES.ocean[shade]
      const o = 4 * ((j + MARGIN) * side + i + MARGIN)
      image.data[o] = r
      image.data[o + 1] = g
      image.data[o + 2] = b
      image.data[o + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
    if (satellite) {
      // Behind the planet: draw it only where the planet isn't.
      ctx.globalCompositeOperation = 'destination-over'
      drawSatellite(step, false)
      ctx.globalCompositeOperation = 'source-over'
      drawSatellite(step, true)
    }
    if (home) drawHome(turn, step)
  }
}
