// Small drawings, one character per pixel.
import { CLOUD, INK, POST, SPACE } from './palette.js?v=bc1c4625'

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
  waddle: ['kk.....', 'ow.....', '.k.....', '.keee..', '.eeeeek', '..eeww.', '..k.k..'],
  peck: ['..eee..', '.eeeeek', 'kkeeww.', 'w..k...', 'o......'],
  hiss: ['....ee..', '...eee..', '...eeee.', 'kkkeeeek', 'ow.eeww.', '....k.k.'],
  // People, facing right: near, further, on the bridge, across the river. Two frames each.
  walk0: ['.hhh.', '.hff.', '..f..', '.jjj.', 'jjjjf', '.jjj.', '.jjj.', '.nnn.', 'n..n.', 'n...n'],
  walk1: ['.hhh.', '.hff.', '..f..', '.jjj.', '.jjj.', '.jjj.', '.jjf.', '.nn..', '.nn..', '.nn..'],
  walk0mid: ['.hh.', '.hf.', 'jjj.', 'jjjf', '.jj.', '.nn.', 'n..n'],
  walk1mid: ['.hh.', '.hf.', '.jj.', '.jj.', '.jj.', '.nn.', '.nn.'],
  walk0small: ['.h.', '.f.', 'jj.', 'jjj', 'n.n'],
  walk1small: ['.h.', '.f.', '.j.', '.jj', '.n.'],
  walk0far: ['f', 'j', 'n'],
  walk1far: ['f', 'j', 'n'],
  ride0: [
    '......ccc....', '......cff....', '.....jjf.....', '....jjjjj....', '....jjj.ff...', '....nn...kl..',
    '....nnn..k...', '.kkk.nn.bkkk.', 'k...kbnbk...k', 'k.k.bbn.k.k.k', 'k...k.n.k...k', '.kkk.....kkk.',
  ],
  ride1: [
    '......ccc....', '......cff....', '.....jjf.....', '....jjjjj....', '....jjj.ff...', '....nn...kl..',
    '....nnnn.k...', '.kkk..n.bkkk.', 'k...kbnbk...k', 'k.k.bbb.k.k.k', 'k...k...k...k', '.kkk.....kkk.',
  ],
  ride0mid: ['....cc...', '....cf...', '...jj....', '...jjjf..', '...nn.kl.', '.k..n..k.', 'k.kbnbk.k', '.k.....k.'],
  ride1mid: ['....cc...', '....cf...', '...jj....', '...jjjf..', '...nn.kl.', '.k..nn.k.', 'k.kbbbk.k', '.k.....k.'],
  ride0small: ['..cc..', '..jf..', '..jjl.', '.wnbw.', 'w.ww.w'],
  ride1small: ['..cc..', '..jf..', '..jjl.', '.wbnw.', 'w.ww.w'],
  ride0far: ['.f.', '.jl', 'k.k'],
  ride1far: ['.f.', '.jl', 'k.k'],
  train: ['wwwwwwwwwwwwww', 'iiiwiiiwiiiwii', 'rrrrrrrrrrrrrr'],
}
const COLOURS = { w: CLOUD[3], g: CLOUD[2], b: CLOUD[1], o: '#327bb0', r: POST, d: '#a83430', k: SPACE, i: INK, h: '#5d3a2e', f: '#d9a07c', j: '#f7c66b', n: '#1c497b', e: '#8d6a4e', c: CLOUD[3], l: 'none' }

export function drawSprite(ctx, name, x, y, swap = {}, flip = false) {
  SPRITES[name].forEach((row, j) => [...row].forEach((c, i) => {
    const colour = swap[c] ?? COLOURS[c]
    if (c === '.' || colour === 'none') return
    ctx.fillStyle = colour
    ctx.fillRect(x + (flip ? row.length - 1 - i : i), y + j, 1, 1)
  }))
}
