<div align="center">

<a href="https://tessera.kition.ai"><img src="assets/readme/home.jpg" alt="Kition Tessera: every kit, one design language. A mosaic of Tessera icons beside the headline." width="100%" /></a>

# Kition Tessera

**Kition Tessera: the design system for AI-native professional software. Design tokens, Tessera Icons, and components for kits.**

Ribbons, docks, color wheels, curves and timelines beside buttons and fields.<br />
One icon family for React, canvas and Rust. One theme that reskins every editor at once.

[tessera.kition.ai](https://tessera.kition.ai) · [Kition](https://kition.ai) · [Developer docs](https://developer.kition.ai)

[Components](https://tessera.kition.ai/components/) · [Icons](https://tessera.kition.ai/icons/) · [Tokens and skins](https://tessera.kition.ai/tokens/) · [Docs](https://tessera.kition.ai/docs/overview/) · [Markdown docs](docs/README.md)

[![CI](https://github.com/KitionAI/kition-tessera/actions/workflows/ci.yml/badge.svg)](https://github.com/KitionAI/kition-tessera/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-5645d4)](LICENSE)
[![Components](https://img.shields.io/badge/components-139-5645d4)](https://tessera.kition.ai/components/)
[![Icons](https://img.shields.io/badge/icons-690-5645d4)](https://tessera.kition.ai/icons/)
[![llms.txt](https://img.shields.io/badge/llms.txt-ready-5645d4)](https://tessera.kition.ai/llms.txt)

</div>

A tessera is one tile of a mosaic. Tessera is the tiles professional editors are built from:
design tokens, an icon set, and the components general-purpose design systems do not have.
Kition's sixteen kits, from Photo and Film to Sheet and CAD, are built from it, so they read as
one suite and any host can reskin them all at once.

<p align="center">
<img src="packages/icons/kit/note.svg" width="40" height="40" alt="Note" />
<img src="packages/icons/kit/table.svg" width="40" height="40" alt="Table" />
<img src="packages/icons/kit/board.svg" width="40" height="40" alt="Board" />
<img src="packages/icons/kit/photo.svg" width="40" height="40" alt="Photo" />
<img src="packages/icons/kit/film.svg" width="40" height="40" alt="Film" />
<img src="packages/icons/kit/doc.svg" width="40" height="40" alt="Doc" />
<img src="packages/icons/kit/sheet.svg" width="40" height="40" alt="Sheet" />
<img src="packages/icons/kit/slide.svg" width="40" height="40" alt="Slide" />
<img src="packages/icons/kit/pdf.svg" width="40" height="40" alt="PDF" />
<img src="packages/icons/kit/html.svg" width="40" height="40" alt="HTML" />
<img src="packages/icons/kit/vector.svg" width="40" height="40" alt="Vector" />
<img src="packages/icons/kit/layout.svg" width="40" height="40" alt="Layout" />
<img src="packages/icons/kit/motion.svg" width="40" height="40" alt="Motion" />
<img src="packages/icons/kit/cad.svg" width="40" height="40" alt="CAD" />
<img src="packages/icons/kit/scene.svg" width="40" height="40" alt="Scene" />
<img src="packages/icons/kit/design.svg" width="40" height="40" alt="Design" />
</p>

## See it

<table>
<tr>
<td width="50%">
<a href="https://tessera.kition.ai/components/"><img src="assets/readme/components.png" alt="The components page: a ribbon, a color wheel and a curve editor running, above cards for every component." /></a>
<p><b>Components made for editors.</b> Ribbon, dock and floating panels, color picker and wheel, curves, histogram, timecode, transport, keyframes, level meter, beside the base controls. <a href="https://tessera.kition.ai/components/">Browse all 139</a>.</p>
</td>
<td width="50%">
<a href="https://tessera.kition.ai/docs/button/"><img src="assets/readme/playground.png" alt="A playground: a button in the Paper and the Graphite skin side by side, controls for its props, and the code that draws it." /></a>
<p><b>A playground on every common component.</b> Change the props, see both skins side by side, and copy the code of exactly what is shown.</p>
</td>
</tr>
<tr>
<td width="50%">
<a href="https://tessera.kition.ai/icons/"><img src="assets/readme/icons.png" alt="The icons page: a grid of tool icons, and one icon's detail with its sizes, uses and code." /></a>
<p><b>690 icons, found by meaning.</b> Search <code>delete</code>, <code>bevel</code> or <code>round corner</code>; take an icon as React, SVG, canvas or Rust. Tool icons carry accents that follow the skin.</p>
</td>
<td width="50%">
<a href="https://tessera.kition.ai/tokens/"><img src="assets/readme/skins.png" alt="The skin workshop: a primary color and radii dress an editor, with contrast checks and the theme a host sends." /></a>
<p><b>Skins from 15 tokens.</b> Pick a primary color and radii, watch an editor take them, check contrast against WCAG AA, and export the theme a host sends.</p>
</td>
</tr>
</table>

## Why Tessera

- **Built for editors.** General design systems stop at forms and tables. Tessera goes on:
  ribbons, docks, color wheels, curves, timecode, transport, and meters.
- **Styled only by tokens.** No component hard-codes a color, radius, or shadow. A skin is one
  value per theme token; send a theme and everything follows.
- **One icon family, everywhere.** Every icon is SVG path data on a 24 grid, so React, a canvas
  `Path2D`, and a Rust engine draw the same shape.
- **An open theme contract.** The theme tokens are the Kit UI protocol's (`--kit-*`, sent
  in `ui/initialize` and `ui/theme`). Any kit that follows the contract can be reskinned by any
  host; Tessera is the quickest way to follow it.
- **Written for people and for language models.** Every guide and component page is also a
  Markdown file in [`docs/`](docs/README.md), with `llms.txt` and `llms-full.txt` on the site,
  and a [guide to building with an AI assistant](https://tessera.kition.ai/docs/ai/).

## Package

[`@kition/tessera`](packages) is the npm package: Tessera in one package, the one Kition's kits
install. It has three parts, each at a subpath of its own (the source of each is a folder of
[`packages/`](packages)):

| Subpath | Source | What |
| --- | --- | --- |
| `@kition/tessera/tokens` | [`packages/tokens`](packages/tokens) | Design tokens as CSS variables and TypeScript; the Paper and Graphite skins as themes |
| `@kition/tessera/icons` | [`packages/icons`](packages/icons) | Tessera Icons: path data, React components, canvas drawing, SVG markup; kit app icons |
| `@kition/tessera/ui` | [`packages/ui`](packages/ui) | Components: base controls, forms, data display, ribbon, dock and floating panels, color, curves, timeline controls |

For engines in Rust, two crates carry the same tokens and icons:
[`kition-tessera-tokens`](crates/kition-tessera-tokens) and
[`kition-tessera-icons`](crates/kition-tessera-icons).

The npm package and the two crates share one version, now 0.2.2026122817.

## Quick start

```bash
pnpm add @kition/tessera
```

Components need React 19 and React DOM 19 or later. The package contains compiled ES modules
and TypeScript declarations; use it in a React app with a bundler such as Vite. There is no root
import: take each part from its subpath. Import the stylesheet once at the app root. It includes
the default Paper theme.

```tsx
import '@kition/tessera/ui/styles.css'
import { Button, IconButton } from '@kition/tessera/ui'
import { LayersIcon } from '@kition/tessera/icons/react'

export function Toolbar() {
  return (
    <>
      <IconButton icon={LayersIcon} label="Layers" />
      <Button variant="primary">Save</Button>
    </>
  )
}
```

Apply a skin by setting its theme tokens (a kit's host does this over the Kit UI protocol):

```ts
import { SKINS } from '@kition/tessera/tokens'

const theme = SKINS.graphite
for (const [name, value] of Object.entries(theme.tokens)) document.documentElement.style.setProperty(name, value)
document.documentElement.dataset.colorScheme = theme.colorScheme
```

Draw the same icon on a canvas, or as SVG markup:

```ts
import { Layers, drawIcon, toSvg } from '@kition/tessera/icons'

drawIcon(ctx, Layers, 8, 8, { size: 16, color: '#5645d4' }) // also in workers
toSvg(Layers, { size: 16 })
```

## Documentation

- **[tessera.kition.ai](https://tessera.kition.ai)**: guides, one page per component with live
  examples and props, icon search, tokens and skins.
- **[`docs/`](docs/README.md)**: the same docs as Markdown, for coding assistants and other tools
  that read text. Also at [`/llms.txt`](https://tessera.kition.ai/llms.txt) and
  [`/llms-full.txt`](https://tessera.kition.ai/llms-full.txt).

The docs' examples import from the parts' package names (`@kition/tessera/ui`); with
`@kition/tessera` installed, write `@kition/tessera/ui` for them.

See [CONTRIBUTING.md](.github/CONTRIBUTING.md) to build and contribute, and [CHANGELOG.md](CHANGELOG.md)
for what changed. Ask questions in [Discussions](https://github.com/KitionAI/kition/discussions) or on
[Discord](https://discord.gg/xKu4UZp3q8).

<!-- kition-family:begin (generated by kition-base from templates/community/repositories.json, its family; edit the data there, not this text) -->
## The Kition family

Kition is the open pro suite for AI: 16 kits, editors that people and AI agents use on the same files, and the products around them ([all repositories](https://github.com/KitionAI)).

| Product | What it is | Links |
| --- | --- | --- |
| Kition Desktop | The open pro suite for AI: 16 editors and an agent in one desktop app | [GitHub](https://github.com/KitionAI/kition) · [kition.ai](https://kition.ai) |
| Kition Showcase | Sample files for every kit | [GitHub](https://github.com/KitionAI/kition-showcase) · [kition.ai/showcase](https://kition.ai/showcase) |
| Kition SDK | Put Kition's editors in your product, and give the same files to your AI agent | [GitHub](https://github.com/KitionAI/kition-sdk) · [developer.kition.ai](https://developer.kition.ai) |
| `kition` command line | Install kits on demand and run them for your agent: `npx @kition/cli` | [developer.kition.ai](https://developer.kition.ai) · [Guide](https://github.com/KitionAI/kition-sdk/blob/main/docs/sdk/cli.md) |
| Kition One | A self-hosted team workspace built on Kition's kits, with real-time co-editing; in development | [one.kition.ai](https://one.kition.ai) |
| Kit Harness Protocol (KHP) | The open protocol by which an AI agent uses a kit | [GitHub](https://github.com/kitharness/kitharness) · [kitharness.org](https://kitharness.org) |
| Kition Base | What Kition's kits are built on: the engine contract, the data model, the protocols and the editor | [GitHub](https://github.com/KitionPkg/kition-base) |
| **Kition Tessera** | The design system for kits | [GitHub](https://github.com/KitionAI/kition-tessera) · [tessera.kition.ai](https://tessera.kition.ai) |
| Kition Universe | A 3D map of the kits and what they make | [GitHub](https://github.com/KitionAI/kition-universe) · [universe.kition.ai](https://universe.kition.ai) |
| Kition Resources | The open fonts and the recordings of instruments the editors use | [GitHub](https://github.com/KitionAI/kition-resources) |

| Product line | Kits |
| --- | --- |
| Office | [Note](https://github.com/KitionAI/kition-note) · [Table](https://github.com/KitionAI/kition-table) · [Board](https://github.com/KitionAI/kition-board) · [Doc](https://github.com/KitionAI/kition-doc) · [Sheet](https://github.com/KitionAI/kition-sheet) · [Slide](https://github.com/KitionAI/kition-slide) · [PDF](https://github.com/KitionAI/kition-pdf) · [HTML](https://github.com/KitionAI/kition-html) |
| Design | [Photo](https://github.com/KitionAI/kition-photo) · [Vector](https://github.com/KitionAI/kition-vector) · [Layout](https://github.com/KitionAI/kition-layout) · [Design](https://github.com/KitionAI/kition-design) |
| Media | [Film](https://github.com/KitionAI/kition-film) · [Motion](https://github.com/KitionAI/kition-motion) |
| Engineering | [CAD](https://github.com/KitionAI/kition-cad) · [Scene](https://github.com/KitionAI/kition-scene) |
<!-- kition-family:end -->

## License

Apache-2.0; see [LICENSE](LICENSE) and [NOTICE](NOTICE). Icons drawn from Lucide keep Lucide's
ISC and MIT notices; see [`packages/icons/NOTICE`](packages/icons/NOTICE). The Kition and Tessera
names and the kit app icons are trademarks of Kition AI.
