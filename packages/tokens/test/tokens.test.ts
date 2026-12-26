import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// @ts-expect-error: plain ESM build script without type declarations
import { declarations, flatten, load, readSkin, skinTheme as themeOf, toCss } from '../scripts/tokens.mjs'
import { KHP_TOKENS, SKINS, SKIN_IDS, TOKENS, skinTheme } from '../src/index'

const here = dirname(fileURLToPath(import.meta.url))
const tokensDir = join(here, '..', 'tokens')
const fixture = readFileSync(join(here, 'fixtures', 'root-baseline.css'), 'utf8')
const css = readFileSync(join(here, '..', 'src', 'generated', 'tokens.css'), 'utf8')

/** The Kit UI protocol's theme token table (section 4), in its order. */
const PROTOCOL_TOKENS = [
  '--kit-font-sans',
  '--kit-font-mono',
  '--kit-surface',
  '--kit-surface-muted',
  '--kit-canvas',
  '--kit-text',
  '--kit-text-muted',
  '--kit-border',
  '--kit-primary',
  '--kit-primary-text',
  '--kit-primary-soft',
  '--kit-danger',
  '--kit-radius-control',
  '--kit-radius-card',
  '--kit-shadow-card',
]

describe('tokens', () => {
  it('marks exactly the Kit UI protocol theme tokens as KHP tokens', () => {
    expect([...KHP_TOKENS]).toEqual(PROTOCOL_TOKENS)
  })

  // Tokens beyond the baseline (status tones, the chart palette) come on top of these.
  it('keeps every :root variable of the baseline, with its value', () => {
    expect(declarations(css, ':root')).toMatchObject(declarations(fixture, ':root'))
  })

  it('are listed in docs/tokens.md with the value each skin draws with, the dark one in Graphite', () => {
    const page = readFileSync(join(here, '..', '..', '..', 'docs', 'tokens.md'), 'utf8')
    const rows = new Map(page.split('\n').filter((line) => line.startsWith('| `--')).map((line) => line.split(/(?<!\\)\|/).slice(1, 4).map((cell) => cell.trim().slice(1, -1))).map(([name, paper, graphite]) => [name, [paper, graphite]]))
    expect([...rows.keys()].sort()).toEqual(TOKENS.map(({ name }) => name).sort())
    const drawn = (skin: 'paper' | 'graphite', { name, value, dark }: (typeof TOKENS)[number]) => (SKINS[skin].tokens as Record<string, string>)[name] ?? (skin === 'graphite' ? dark : null) ?? value
    for (const token of TOKENS) expect(rows.get(token.name), token.name).toEqual([drawn('paper', token), drawn('graphite', token)])
    expect(rows.get('--kui-chart-1')).toEqual(['#5645d4', '#9184f2'])
  })

  it('keeps every dark override of the baseline, with its value', () => {
    expect(declarations(css, ":root[data-color-scheme='dark']")).toMatchObject(declarations(fixture, ":root[data-color-scheme='dark']"))
  })

  it('keeps the default Paper design values', () => {
    expect(SKINS.paper.colorScheme).toBe('light')
    expect(SKINS.paper.tokens['--kit-primary']).toBe('#5645d4')
    expect(SKINS.paper.tokens['--kit-surface']).toBe('#ffffff')
    expect(SKINS.paper.tokens['--kit-radius-control']).toBe('8px')
    expect(SKINS.paper.tokens['--kit-radius-card']).toBe('12px')
  })

  it('gives every skin every theme token', () => {
    expect(SKIN_IDS[0]).toBe('paper')
    for (const id of SKIN_IDS) expect(Object.keys(SKINS[id].tokens)).toEqual(PROTOCOL_TOKENS)
    expect(SKINS.graphite.colorScheme).toBe('dark')
    expect(SKINS.graphite.tokens['--kit-radius-card']).toBe('12px')
  })

  it('keeps text readable in every skin (WCAG AA, 4.5:1)', () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const contrast = (a: string, b: string) => {
      const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
      return (x + 0.05) / (y + 0.05)
    }
    for (const id of SKIN_IDS) {
      const tokens = SKINS[id].tokens
      expect(contrast(tokens['--kit-primary'], tokens['--kit-primary-text']), `${id}: primary text`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(tokens['--kit-surface'], tokens['--kit-text']), `${id}: text`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(tokens['--kit-surface'], tokens['--kit-text-muted']), `${id}: muted text`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps the status, info, subtle-text and danger tokens readable in both schemes', () => {
    const light = declarations(css, ':root') as Record<string, string>
    const schemes: Record<string, Record<string, string>> = {
      paper: { ...light, ...SKINS.paper.tokens },
      graphite: { ...light, ...(declarations(css, ":root[data-color-scheme='dark']") as Record<string, string>), ...SKINS.graphite.tokens },
    }
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const hex = (channels: number[]) => `#${channels.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`
    // A token's colour as a hex: a hex, a var(), or a color-mix of two of them in sRGB.
    const resolve = (value: string, tokens: Record<string, string>): string => {
      const text = value.trim()
      const ref = /^var\((--[\w-]+)\)$/.exec(text)
      if (ref) return resolve(tokens[ref[1]], tokens)
      const mix = /^color-mix\(in srgb, (.+) (\d+)%, (.+)\)$/.exec(text)
      if (mix) {
        const [a, b] = [rgb(resolve(mix[1], tokens)), rgb(resolve(mix[3], tokens))]
        const share = Number(mix[2]) / 100
        return hex(a.map((c, i) => c * share + b[i] * (1 - share)))
      }
      return text
    }
    const luminance = (color: string) => {
      const [r, g, b] = rgb(color).map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const contrast = (a: string, b: string) => {
      const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
      return (x + 0.05) / (y + 0.05)
    }
    for (const [id, tokens] of Object.entries(schemes)) {
      const color = (name: string) => resolve(`var(${name})`, tokens)
      expect(contrast(color('--kit-danger'), color('--kui-danger-text')), `${id}: text on danger`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(color('--kit-surface'), color('--kui-danger-strong')), `${id}: strong danger on the surface`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(color('--kui-danger-soft'), color('--kui-danger-strong')), `${id}: strong danger on its soft tint`).toBeGreaterThanOrEqual(4.5)
      for (const tone of ['success', 'warning', 'info']) {
        expect(contrast(color('--kit-surface'), color(`--kui-${tone}`)), `${id}: ${tone} on the surface`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(color(`--kui-${tone}-soft`), color(`--kui-${tone}`)), `${id}: ${tone} on its soft tint`).toBeGreaterThanOrEqual(4.5)
        // The border is seen against the surface and the soft tint (non-text: 1.3:1 is enough to tell).
        expect(contrast(color('--kit-surface'), color(`--kui-${tone}-border`)), `${id}: ${tone} border`).toBeGreaterThanOrEqual(1.3)
      }
      expect(contrast(color('--kit-surface'), color('--kui-danger-border')), `${id}: danger border`).toBeGreaterThanOrEqual(1.3)
      const subtle = contrast(color('--kit-surface'), color('--kui-text-subtle'))
      expect(subtle, `${id}: subtle text`).toBeGreaterThanOrEqual(3)
      expect(subtle, `${id}: subtle below muted`).toBeLessThan(contrast(color('--kit-surface'), color('--kit-text-muted')))
    }
  })

  it('keeps neighbouring chart colours apart, for full colour vision and for red-green colour blindness', () => {
    // What a person sees of a linear sRGB colour (Machado, Oliveira and Fernandes 2009, full severity).
    const vision = {
      'full colour vision': [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
      protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
      deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
    }
    const linear = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    // Oklab, where equal distances look equally far apart.
    const oklab = ([r, g, b]: number[]) => {
      const [l, m, s] = [
        0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b,
        0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
        0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b,
      ].map(Math.cbrt)
      return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
    }
    const distance = (a: string, b: string, matrix: number[][]) => {
      const seen = (hex: string) => oklab(matrix.map((row) => Math.min(1, Math.max(0, row.reduce((sum, share, i) => sum + share * linear(hex)[i], 0)))))
      const [p, q] = [seen(a), seen(b)]
      return 100 * Math.hypot(...p.map((c, i) => c - q[i]))
    }
    const palette = TOKENS.filter((token) => token.name.startsWith('--kui-chart-'))
    expect(palette).toHaveLength(6)
    for (const scheme of ['light', 'dark'] as const) {
      const colors = palette.map((token) => (scheme === 'dark' ? token.dark! : token.value))
      for (const [who, matrix] of Object.entries(vision)) {
        // The sixth series is followed by the first again.
        colors.forEach((color, i) => {
          const next = colors[(i + 1) % colors.length]
          expect(distance(color, next, matrix), `${scheme}, ${who}: ${color} beside ${next}`).toBeGreaterThanOrEqual(who === 'full colour vision' ? 15 : 8)
        })
      }
    }
  })

  it('hands out copies of a skin theme', () => {
    const theme = skinTheme('paper')!
    theme.tokens['--kit-primary'] = '#000000'
    expect(SKINS.paper.tokens['--kit-primary']).toBe('#5645d4')
    expect(skinTheme('missing')).toBeNull()
  })

  it('lists tokens once each', () => {
    expect(new Set(TOKENS.map((token) => token.name)).size).toBe(TOKENS.length)
  })
})

describe('token files', () => {
  const { base } = load(tokensDir)

  it('rejects a skin that overrides a token the base does not define', () => {
    const skin = { $extensions: { 'ai.kition.tessera': { skin: 'bad', colorScheme: 'light' } }, kit: { nope: { $value: '#000' } } }
    expect(() => readSkin(skin, base)).toThrow('--kit-nope is not a base token')
  })

  it('rejects a skin without a color scheme', () => {
    expect(() => readSkin({ $extensions: { 'ai.kition.tessera': { skin: 'bad' } } }, base)).toThrow('colorScheme')
  })

  it('rejects a token whose value is not a CSS string', () => {
    expect(() => flatten({ kit: { size: { $value: 8 } } })).toThrow('kit.size: $value must be a CSS string')
  })

  it('rejects a token defined twice', () => {
    expect(() => flatten({ kit: { 'a-b': { $value: '1' } }, 'kit-a': { b: { $value: '2' } } })).toThrow('--kit-a-b is defined twice')
  })

  it('sends only theme tokens to hosts', () => {
    const theme = themeOf({ id: 'x', colorScheme: 'dark', description: '', overrides: { '--kit-text': '#fff' } }, base)
    expect(theme.colorScheme).toBe('dark')
    expect(theme.tokens['--kit-text']).toBe('#fff')
    expect(theme.tokens['--kui-bar-height']).toBeUndefined()
  })

  it('writes a dark block only for tokens with a dark value', () => {
    expect(toCss(flatten({ kit: { a: { $value: '1' } } }))).not.toContain('data-color-scheme')
  })
})
