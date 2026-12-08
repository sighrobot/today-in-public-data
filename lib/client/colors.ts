/**
 * Categorical palette for source columns, assigned by position in the user's
 * selection so that visible sources stay distinct. Text colour is picked for
 * contrast against each swatch.
 */
export const PALETTE = [
  '#4269d0',
  '#efb118',
  '#ff725c',
  '#6cc5b0',
  '#3ca951',
  '#ff8ab7',
  '#a463f2',
  '#97bbf5',
  '#9c6b4e',
  '#e2725b',
  '#2a9d8f',
  '#c9b400',
  '#d45087',
  '#5d7a99',
]

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export interface Swatch {
  bg: string
  fg: string
}

export function swatch(index: number): Swatch {
  const bg = PALETTE[index % PALETTE.length]
  return { bg, fg: luminance(bg) > 0.3 ? '#16161d' : '#ffffff' }
}
