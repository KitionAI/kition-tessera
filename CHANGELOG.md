# Changelog

Notable changes to Kition Tessera's npm package and Rust crates, which share one version. New
changes go under **Unreleased**; before 1.0 a minor version may change an API, and such a change
is listed under **Changed** with how to move.

## Unreleased

## 0.1.0

First public version.

- `@kition/tessera`: Tessera in one package, the one kits install. Its three parts are at
  subpaths:
  - `@kition/tessera/tokens`: the Kit Harness Protocol theme tokens, Tessera's component tokens,
    and the Paper and Graphite skins, as CSS variables and TypeScript.
  - `@kition/tessera/icons`: Tessera Icons as SVG path data, React components, canvas drawing and
    SVG markup, with search words and the kit app icons.
  - `@kition/tessera/ui`: React components for editors, from base controls and forms to ribbons,
    docks, colour controls, curves and timeline controls, styled only through the theme tokens,
    with English and Chinese strings.
- `kition-tessera-tokens` and `kition-tessera-icons`: the same tokens and icons as Rust crates,
  for engines that draw on the canvas.
