import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { SKINS, TOKENS } from '../../tokens/src/index'
import { brandTokens, contrast, textOn, validBrand } from './brand'

const here = dirname(fileURLToPath(import.meta.url))

describe('brand colors', () => {
  it('measures WCAG contrast', () => {
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5)
    expect(contrast('#2b5fd9', '#ffffff')).toBeCloseTo(5.61, 1)
  })

  it('puts white text on a light-scheme brand and black on a dark-scheme one', () => {
    expect(textOn('#2b5fd9')).toBe('#ffffff')
    expect(textOn('#6b9bff')).toBe('#000000')
  })

  it('makes the primary tokens for a scheme', () => {
    const brand = { light: '#2b5fd9', dark: '#6b9bff' }
    expect(brandTokens(brand, 'light')).toEqual({ '--kit-primary': '#2b5fd9', '--kit-primary-text': '#ffffff', '--kit-primary-soft': 'rgba(43, 95, 217, 0.1)' })
    expect(brandTokens(brand, 'dark')).toEqual({ '--kit-primary': '#6b9bff', '--kit-primary-text': '#000000', '--kit-primary-soft': 'rgba(107, 155, 255, 0.2)' })
  })

  it('validates a brand before it becomes a color', () => {
    const brand = { light: '#2b5fd9', dark: '#6b9bff' }
    expect(validBrand(brand)).toEqual(brand)
    expect(validBrand(undefined)).toBeNull()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(validBrand({ light: '#fff', dark: '#6b9bff' })).toBeNull()
    expect(validBrand({ light: '#gggggg', dark: '#6b9bff' })).toBeNull()
    expect(validBrand('blue')).toBeNull()
    expect(warn).toHaveBeenCalledTimes(3)
    warn.mockRestore()
  })

  it('keeps brand text readable on its own tint, for every kit and scheme (WCAG AA, 4.5:1)', () => {
    const kits = JSON.parse(readFileSync(join(here, '../../icons/kit/colors.json'), 'utf8')) as Record<string, { light: string; dark: string }>
    const strong = TOKENS.find((token) => token.name === '--kui-primary-strong')
    expect(strong).toBeDefined()
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const mix = (a: string, b: string, share: number) => `#${rgb(a).map((c, i) => Math.round(c * share + rgb(b)[i] * (1 - share)).toString(16).padStart(2, '0')).join('')}`
    for (const [kit, brand] of Object.entries(kits).filter(([name]) => !name.startsWith('$'))) {
      for (const scheme of ['light', 'dark'] as const) {
        const theme = SKINS[scheme === 'dark' ? 'graphite' : 'paper'].tokens
        const value = (scheme === 'dark' ? strong!.dark : null) ?? strong!.value
        const share = Number(/^color-mix\(in srgb, var\(--kit-primary\) (\d+)%, var\(--kit-text\)\)$/.exec(value)?.[1]) / 100
        const tokens = brandTokens(brand, scheme)
        const tint = Number(/, ([\d.]+)\)$/.exec(tokens['--kit-primary-soft'])?.[1])
        const text = mix(tokens['--kit-primary'], theme['--kit-text'], share)
        for (const surface of ['--kit-surface', '--kit-surface-muted'] as const) {
          expect(contrast(text, mix(tokens['--kit-primary'], theme[surface], tint)), `${kit}, ${scheme}, on ${surface}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })

  it('never puts the plain brand color as text on the brand tint', () => {
    const css = readFileSync(join(here, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const pairs = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , body]) => /(^|[;\s])color:\s*var\(--kit-primary\)/.test(body) && /background(-color)?:\s*var\(--kit-primary-soft\)/.test(body))
      .map(([, selector]) => selector.trim())
    expect(pairs).toEqual([])
  })
})
