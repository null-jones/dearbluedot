// Small drawings, one character per pixel.
import { CLOUD, INK, POST, SPACE } from './palette.js?v=aab9e711'

export const SPRITES = {
  satellite: ['bb.w.bb', 'bbwwwbb', 'bb.w.bb'],
  moon: ['..wwww..', '.wwwwww.', 'wwgwwwww', 'wwwwwgww', 'wwwwwwww', 'wgwwwwww', '.wwwgww.', '..wwww..'],
  mailbox: [
    '..rrrrrr..', '.rrrrrrrr.', 'rrrrrrrrrd', 'rkkkkkkkrd', 'rrrrrrrrrd', 'rrwwwwwrrd',
    'rrwwowwrrd', 'rrwwwwwrrd', 'rrrrrrrrrd', 'rrrrrrrrrd', 'rrrrrrrrrd', '.k......k.',
  ],
  letter: ['wwwwwwwwwwww', 'wgwwwwwwwwgw', 'wwgwwwwwwgww', 'wwwgwwwwgwww', 'wwwwggggwwww', 'wwwwwwwwwwww', 'wwwwwwwwwwww', 'gggggggggggg'],
  writer: ['.hhh...', '.hff...', '.ff....', 'jjjj...', 'jjjjfww', 'jjjj.ww', 'jjj....', '.nnn...', '.n.n...', '.n.n...'],
  goose: ['kk.....', 'ow.....', '.k.....', '.keee..', '.eeeeek', '..eeww.', '...k...'],
  grazing: ['..eee..', '.eeeeek', 'k.eeww.', 'kw.k...', 'o......'],
  train: ['wwwwwwwwwwwwww', 'iiiwiiiwiiiwii', 'rrrrrrrrrrrrrr'],
}
const COLOURS = { w: CLOUD[3], g: CLOUD[2], b: CLOUD[1], o: '#327bb0', r: POST, d: '#a83430', k: SPACE, i: INK, h: '#5d3a2e', f: '#d9a07c', j: '#f7c66b', n: '#1c497b', e: '#8d6a4e' }

export function drawSprite(ctx, name, x, y, swap = {}) {
  SPRITES[name].forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '.') return
    ctx.fillStyle = swap[c] ?? COLOURS[c]
    ctx.fillRect(x + i, y + j, 1, 1)
  }))
}
