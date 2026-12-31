// The whole palette. Everything we draw is made of these.
export const SPACE = '#0b1730'
export const INK = '#102746'
export const OCEAN = ['#173762', '#1c497b', '#23619b', '#327bb0', '#509acc']
export const LAND = ['#205254', '#306e68', '#4b8f77', '#73ac86', '#accf95']
export const CLOUD = ['#5a87a4', '#90c9df', '#b0d4df', '#edf8f3']
export const LAMP = '#f7c66b'
export const POST = '#d6483b'

// Sky, from space down to the horizon, and the light each one throws.
export const SKIES = {
  night: {
    sky: [SPACE, INK, '#173762', '#1c497b', '#2a5f92'],
    peak: ['#2b4d78', '#1d3860'], snow: ['#90b4cc', '#5a7ea0'],
    hills: ['#1b4150', '#17363f'], tree: ['#14323a', '#0f2730'],
    glass: ['#24426e', '#1c3459', '#152947'], stone: ['#2c4468', '#20344f', '#1a2a45'],
    lit: .5, river: ['#173762', '#2a5f92', '#f7c66b'], water: '#122a4e', bank: '#17363f',
  },
  dawn: {
    sky: [SPACE, '#173762', '#34508a', '#7470a6', '#c98ba2', '#f3b596', '#fbdfb0'],
    peak: ['#8c86b0', '#66679a'], snow: ['#fde3d2', '#d9a9b6'],
    hills: ['#5d8583', '#3f6c70'], tree: ['#2f5b5d', '#234a50'],
    glass: ['#b9bcd4', '#8b90b8', '#676f9f'], stone: ['#d9b9b6', '#a98f9f', '#7d6f8d'],
    lit: .22, river: ['#7f86b4', '#e9b7a4', '#fbdfb0'], water: '#676f9f', bank: '#306e68',
  },
  day: {
    sky: [SPACE, '#173762', '#1c497b', '#23619b', '#327bb0', '#509acc', '#90c9df', '#d3ecee'],
    peak: ['#7fa5bd', '#5a87a4'], snow: ['#ffffff', '#b0d4df'],
    hills: ['#73ac86', '#4b8f77'], tree: ['#306e68', '#205254'],
    glass: ['#a9d3e2', '#6fa9c6', '#4a86ab'], stone: ['#eef0e6', '#c5cdc9', '#93a5ab'],
    lit: 0, river: ['#327bb0', '#509acc', '#d3ecee'], water: '#23619b', bank: '#4b8f77',
  },
  dusk: {
    sky: [SPACE, '#173762', '#2c3d78', '#5b4684', '#a35078', '#df7260', '#f5a854', '#fbdc8c'],
    peak: ['#5d4f86', '#443c70'], snow: ['#f7b39a', '#9c6a94'],
    hills: ['#3d4a68', '#2c3a58'], tree: ['#22304c', '#1a2540'],
    glass: ['#6a5a8e', '#4b4478', '#363562'], stone: ['#8a5f82', '#5d4872', '#42375f'],
    lit: .42, river: ['#5b4684', '#df7260', '#fbdc8c'], water: '#3b3a72', bank: '#22304c',
  },
}
