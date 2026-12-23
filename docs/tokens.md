# Tokens and skins

Every value a Tessera component draws with is a CSS variable. The 15 theme tokens are the Kit Harness Protocol's (Kit UI protocol, section 4): a host sends them in `ui/initialize` and `ui/theme`, and every kit that follows the protocol takes the skin. The component tokens are Tessera's own layout values. A skin (Paper, Graphite) is one value per theme token.

Package: `@kition/tessera` (`@kition/tessera/tokens`: CSS variables, TypeScript) and the Rust crate `kition-tessera-tokens` · [On the site](https://tessera.kition.ai/tokens/) · [Theming guide](guides/theming.md)

```ts
import '@kition/tessera/tokens/tokens.css' // the Paper values on :root
import { SKINS, skinTheme } from '@kition/tessera/tokens'

const theme = skinTheme('graphite') // { colorScheme, tokens }, ready to send as ui/theme
```

## Theme tokens (sent by hosts)

| Token | Paper | Graphite | Meaning |
| --- | --- | --- | --- |
| `--kit-font-sans` | `Inter, system-ui, -apple-system, 'SF Pro Text', 'Segoe UI', Roboto, 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', sans-serif` | `Inter, system-ui, -apple-system, 'SF Pro Text', 'Segoe UI', Roboto, 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', sans-serif` | Interface font stack |
| `--kit-font-mono` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Monospace font stack |
| `--kit-surface` | `#ffffff` | `#1b1e23` | Editor background |
| `--kit-surface-muted` | `#fafaf9` | `#22262c` | Panels, rails, ribbon background |
| `--kit-canvas` | `#f6f5f4` | `#15171b` | Behind the document (pasteboard) |
| `--kit-text` | `#1a1a1a` | `#eceff1` | Primary text |
| `--kit-text-muted` | `#5d5b54` | `#a9b0ba` | Secondary text |
| `--kit-border` | `#e5e3df` | `#33373e` | Hairlines and control borders |
| `--kit-primary` | `#5645d4` | `#8b7ff0` | Primary action, selection, focus |
| `--kit-primary-text` | `#ffffff` | `#0b0a1f` | Text on primary |
| `--kit-primary-soft` | `rgba(86, 69, 212, 0.1)` | `rgba(86, 69, 212, 0.1)` | Selected and hovered backgrounds |
| `--kit-danger` | `#e03131` | `#e03131` | Destructive and error |
| `--kit-radius-control` | `8px` | `8px` | Buttons, inputs |
| `--kit-radius-card` | `12px` | `12px` | Cards, panels, dialogs |
| `--kit-shadow-card` | `0 1px 2px rgba(15, 15, 15, 0.06), 0 4px 16px rgba(15, 15, 15, 0.06)` | `0 1px 2px rgba(15, 15, 15, 0.06), 0 4px 16px rgba(15, 15, 15, 0.06)` | Card and popover shadow |

## Component tokens (Tessera's own)

| Token | Paper | Graphite | Meaning |
| --- | --- | --- | --- |
| `--kit-meter-bg` | `#e9e8e4` | `#e9e8e4` | Level meter track |
| `--kit-meter-ok` | `#2f9e44` | `#2f9e44` | Level meter green gradient, at the floor |
| `--kit-meter-ok-high` | `#40c057` | `#40c057` | Level meter green gradient, at -12 dB |
| `--kit-meter-warn` | `#e8a200` | `#e8a200` | Level meter yellow band |
| `--kit-meter-clip` | `#e03131` | `#e03131` | Level meter red band |
| `--kui-bar-height` | `36px` | `36px` | The top strip of both shells |
| `--kui-ribbon-row` | `24px` | `24px` | A ribbon row |
| `--kui-tab-underline` | `2px` | `2px` | The selected tab's underline |
| `--kui-tab-selected-weight` | `600` | `600` | The selected tab's font weight |
| `--kui-control-3xs` | `18px` | `18px` | Control height 3xs: controls in a node editor's 24 px rows |
| `--kui-control-2xs` | `24px` | `24px` | Control height 2xs: a ribbon row's fields and buttons, as tall as --kui-ribbon-row |
| `--kui-control-xs` | `28px` | `28px` | Control height xs: dense panels, level with Choice and .kui-field |
| `--kui-control-sm` | `32px` | `32px` | Control height sm: toolbars and dense rows (the fields' default) |
| `--kui-control-md` | `36px` | `36px` | Control height md: settings panels and dialogs |
| `--kui-control-lg` | `40px` | `40px` | Control height lg: forms and calls to action |
| `--kui-font-size-2xs` | `10px` | `10px` | Type scale 2xs: the smallest marks (a count in a dense row) |
| `--kui-font-size-xs` | `11px` | `11px` | Type scale xs: ribbon group labels, controls of 3xs height |
| `--kui-font-size-sm` | `12px` | `12px` | Type scale sm: captions, hints, the status bar, controls of 2xs height |
| `--kui-font-size-md` | `13px` | `13px` | Type scale md: the editor's body text, controls of xs and sm height |
| `--kui-font-size-lg` | `14px` | `14px` | Type scale lg: controls of md and lg height, page text |
| `--kui-font-size-xl` | `16px` | `16px` | Type scale xl: section headings |
| `--kui-font-size-2xl` | `18px` | `18px` | Type scale 2xl: dialog and page titles |
| `--kui-font-size-3xl` | `20px` | `20px` | Type scale 3xl: the largest titles |
| `--kui-radius-xs` | `2px` | `2px` | Radius xs: marks, cells, and small thumbs |
| `--kui-radius-sm` | `4px` | `4px` | Radius sm: swatches, and controls of 3xs height |
| `--kui-radius-md` | `6px` | `6px` | Radius md: chips and small tiles (controls take --kit-radius-control) |
| `--kui-hover` | `color-mix(in srgb, var(--kit-text) 7%, transparent)` | `color-mix(in srgb, var(--kit-text) 7%, transparent)` | A control under the pointer: neutral, unlike a pressed toggle's --kit-primary-soft |
| `--kui-select-chevron` | `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235d5b54' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")` | `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235d5b54' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")` | Chevron-down for drop-downs, in --kit-text-muted (a data URI cannot read a variable) |
| `--kui-success` | `#18794e` | `#18794e` | Success: done, active, paid (tags, alerts, results); text on its own soft tint |
| `--kui-warning` | `#ad5700` | `#ad5700` | Warning: pending, needs attention (tags, alerts, results); text on its own soft tint |
| `--kui-info` | `#0b68b8` | `#0b68b8` | Information: a note, a tip, a neutral status (tags, alerts); text on its own soft tint |
| `--kui-success-soft` | `color-mix(in srgb, var(--kui-success) 8%, var(--kit-surface))` | `color-mix(in srgb, var(--kui-success) 8%, var(--kit-surface))` | Success's soft background (a notice, a tag, a passed check): the tone toward the surface |
| `--kui-success-border` | `color-mix(in srgb, var(--kui-success) 30%, var(--kit-surface))` | `color-mix(in srgb, var(--kui-success) 30%, var(--kit-surface))` | Success's border on its soft background |
| `--kui-warning-soft` | `color-mix(in srgb, var(--kui-warning) 8%, var(--kit-surface))` | `color-mix(in srgb, var(--kui-warning) 8%, var(--kit-surface))` | Warning's soft background: the tone toward the surface |
| `--kui-warning-border` | `color-mix(in srgb, var(--kui-warning) 30%, var(--kit-surface))` | `color-mix(in srgb, var(--kui-warning) 30%, var(--kit-surface))` | Warning's border on its soft background |
| `--kui-info-soft` | `color-mix(in srgb, var(--kui-info) 8%, var(--kit-surface))` | `color-mix(in srgb, var(--kui-info) 8%, var(--kit-surface))` | Information's soft background: the tone toward the surface |
| `--kui-info-border` | `color-mix(in srgb, var(--kui-info) 30%, var(--kit-surface))` | `color-mix(in srgb, var(--kui-info) 30%, var(--kit-surface))` | Information's border on its soft background |
| `--kui-danger-text` | `#ffffff` | `#ffffff` | Text and icons on a --kit-danger fill (a Delete button) |
| `--kui-primary-strong` | `color-mix(in srgb, var(--kit-primary) 85%, var(--kit-text))` | `color-mix(in srgb, var(--kit-primary) 85%, var(--kit-text))` | The primary color as text or an icon on --kit-primary-soft (a pressed toggle, Ask Agent), at 4.5:1 for every kit's brand; --kit-primary is for fills, borders and text on the surface |
| `--kui-danger-strong` | `#c92a2a` | `#c92a2a` | Danger as text on the surface or on --kui-danger-soft (an error message), at 4.5:1; --kit-danger is for fills, icons and marks |
| `--kui-danger-soft` | `color-mix(in srgb, var(--kit-danger) 8%, var(--kit-surface))` | `color-mix(in srgb, var(--kit-danger) 8%, var(--kit-surface))` | Danger's soft background (an error notice, an invalid row): the tone toward the surface |
| `--kui-danger-border` | `color-mix(in srgb, var(--kit-danger) 30%, var(--kit-surface))` | `color-mix(in srgb, var(--kit-danger) 30%, var(--kit-surface))` | Danger's border on its soft background, or around an invalid field |
| `--kui-text-subtle` | `#85827a` | `#85827a` | A third text level after --kit-text and --kit-text-muted: captions, counts, hints (at least 3:1; not for text a person must read to act) |
| `--kui-pressed` | `color-mix(in srgb, var(--kit-text) 12%, transparent)` | `color-mix(in srgb, var(--kit-text) 12%, transparent)` | A control held down, or a toggle pressed in a neutral tone: one step past --kui-hover |
| `--kui-chart-1` | `#5645d4` | `#5645d4` | Chart series 1: lines and their legend swatches, in order |
| `--kui-chart-2` | `#0d74ce` | `#0d74ce` | Chart series 2: lines and their legend swatches, in order |
| `--kui-chart-3` | `#18794e` | `#18794e` | Chart series 3: lines and their legend swatches, in order |
| `--kui-chart-4` | `#ad5700` | `#ad5700` | Chart series 4: lines and their legend swatches, in order |
| `--kui-chart-5` | `#ce2c31` | `#ce2c31` | Chart series 5: lines and their legend swatches, in order |
| `--kui-chart-6` | `#8145b5` | `#8145b5` | Chart series 6: lines and their legend swatches, in order |

## Rules

- A component never hard-codes a colour, radius, font, or shadow: it reads a token.
- An app that is not a kit sets the same variables in its own stylesheet.
- Every skin is held to WCAG AA contrast by the token tests.
- The source of every value is `packages/tokens/tokens/*.tokens.json`.
