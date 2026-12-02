# Changelog

Notable changes to Kition Tessera's npm package and Rust crates, which share one version. New
changes go under **Unreleased**; before 1.0 a minor version may change an API, and such a change
is listed under **Changed** with how to move.

## Unreleased

### Changed

- `ExportDialog` passes the selected format’s fields to `onExport(value)`. The destination can
  offer an editable file name, and size fields can offer named width and height presets.
- `ListBox`/`TreeView` and `Gallery` pointer drags call `pointerDrag.onDrop` before
  `pointerDrag.onEnd` (it was the other way round), so a kit that clears its drag state in `onEnd`
  still has it in `onDrop`. A kit that kept the ended drag for `onDrop` can read its live state
  there instead. Escape and other cancels still call only `onEnd`.

### Fixed

- `Tabs` with `renameDrag`: after a rename ended by dragging its field, the next rename of that
  tab ignored Enter in WebKit, which sends no blur to a removed field.
- `MenuItem`: its label is no box of its own (`.kui-menu-item-label` is `display: contents`), so in
  WebKit the `innerText` of a row without a shortcut or description no longer ends with a line break.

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
