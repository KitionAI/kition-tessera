# Contributing to Kition Tessera

Thank you for contributing. Tessera is used by every Kition kit and is meant for third-party
kits and hosts, so its API is public: names change deliberately, and every change keeps the
checks green.

## Scope

| Path | Contents |
| --- | --- |
| `packages/` | `@kition/tessera`, the one npm package (`package.json`, `README.md`, `NOTICE`); its three parts are the folders below, each at a subpath of the package |
| `packages/tokens` | `@kition/tessera/tokens`: token sources (`tokens/*.tokens.json`) and the generator for CSS, TypeScript, and Rust |
| `packages/icons` | `@kition/tessera/icons`: the icon list (`icons.json`), Tessera's drawings (`svg/`), kit app icons (`kit/`), and the generator |
| `packages/ui` | `@kition/tessera/ui`: the React components, their stylesheet, and their strings (`locales/`) |
| `crates/` | The Rust crates generated from the tokens and the icons |
| `docs/` | The Markdown docs (generated; `docs/icon-style.md`, the icon style rules, is written by hand, and `docs/quality.md`, the testing rules, comes from kition-base's quality template) |
| `site/` | The site at tessera.kition.ai, and the source of the docs: `site/src/docs/registry.ts` and `site/src/docs/demos/` |

A new or changed component comes with its page in the same pull request: an entry in
`site/src/docs/registry.ts` (a one-sentence summary, when to use it, when not to), each example
as a complete file in `site/src/docs/demos/`, then `pnpm build:docs`.

## Local setup

Use Node.js 24.22.1 or later, pnpm 10.34.9 (pinned in `package.json`), and Rust 1.95 or later
with rustfmt and clippy. All regular builds and checks work from this checkout alone.

```bash
pnpm install --frozen-lockfile
pnpm build            # regenerate tokens and icons; compile the npm package into packages/dist/
pnpm build:docs       # regenerate docs/, llms.txt, llms-full.txt, and the props tables
pnpm typecheck        # TypeScript
pnpm test             # JavaScript and React tests
pnpm check            # generated files current, types, tests, rustfmt, clippy, cargo test
pnpm check:pack       # build and pack locally; check Node, types, tree shaking, CSS, and source maps
pnpm dev              # the site at http://127.0.0.1:4340, from the packages' source
pnpm build:site       # the static site in site/dist
pnpm --filter @kition/tessera-site preview # preview the static site at http://127.0.0.1:4341
```

`pnpm build:packages` compiles the package into `packages/dist/` without regenerating sources
(`scripts/build-packages.mjs`): each part's JavaScript, CSS and exported files under
`dist/<part>/` and the declarations under `dist/types/`, with the imports from one part to
another made relative. In this checkout, and in a kit that links it, `exports` in
`packages/package.json` point at the TypeScript source; `pnpm pack` applies
`publishConfig.exports`, which point at `dist/`. A new export needs both, and its subpath in
`EXPORTS` of `scripts/check-pack.mjs`; `pnpm check:pack` fails until they match.
`pnpm release:dry` runs the local pack check: it creates a temporary tarball, inspects it, and
removes it without publishing.

The site prerenders every page to static HTML at its own path (`/docs/button/`,
`/icons/layers/`) with its title, description, canonical link, and Open Graph tags, plus
`sitemap.xml`, `robots.txt`, `404.html`, the Markdown docs, and `THIRD_PARTY_LICENSES.txt`.
It is configured for hosting at
`tessera.kition.ai` as Cloudflare Workers Static Assets ([`site/wrangler.jsonc`](../site/wrangler.jsonc)):
`pnpm --filter @kition/tessera-site run deploy` builds and deploys, `run deploy:check` does a
dry run without a login.

Maintainers can run `pnpm check:consumers` to check that kition-base's kit-editor takes Tessera's
stylesheet without tokens of its own, and that the brand sources have Tessera's kit icons and colors. Select kition-base with `KITION_BASE_DIR` (or a sibling checkout) and the
brand sources with `KITION_DIR`. Public builds and checks need only this repository.

## How it is made

- **Tokens.** The source of every value is
  [`packages/tokens/tokens/`](../packages/tokens/tokens): `base.tokens.json` (every token with its
  Paper value, in the Design Tokens Community Group structure) and one file per skin.
  `pnpm build:tokens` generates the CSS, TypeScript, and Rust.
- **Icons.** [`packages/icons/icons.json`](../packages/icons/icons.json) lists the set; each icon is
  a list of SVG path strings (`paths` stroked, `fills` filled). Part of the set is drawn from
  [Lucide](https://lucide.dev) under its Lucide names (`FROM_LUCIDE` maps every lucide-react
  name), so code moves off `lucide-react` without visual change; Tessera's own drawings replace
  them over time by the rules in [`docs/icon-style.md`](../docs/icon-style.md).
- **Components.** They draw only through the theme tokens and ask the app around them for two
  things: strings (`StringsProvider`; English without one, `zh-CN` included) and element states
  (`ElementsProvider`). Class names start with `kui-`.

## Rules

These rules apply to people and to coding agents alike. The ones that most often matter:

- **English** for code, comments, docs, token descriptions, and icon names. Two exceptions:
  component strings in other languages go in `packages/ui/locales/<locale>.json`, with every key
  of `en-US.json`; and the words people search icons by in other languages (`zh` in
  `packages/icons/keywords.json`) are searched and never shown. The site, the READMEs and the
  Markdown docs stay in English.
- **Never edit generated files** (`packages/*/src/generated/`, `crates/*/src/generated.rs`,
  `docs/guides/`, `docs/components/`, `docs/README.md`, `docs/tokens.md`, `docs/icons.md`,
  `site/public/llms*.txt`, `site/src/docs/api.json`). Change the source and run `pnpm build` or
  `pnpm build:docs`. `docs/icon-style.md` is written by hand; `docs/quality.md` comes from
  kition-base's quality template (`node <kition-base>/tools/sync-quality.mjs .`).
- **Tests are the spec**: [docs/quality.md](../docs/quality.md) has the testing rules, the
  pre-finish check (`pnpm check`) and what counts as an expected result.
- **Components style only through tokens.** No color, radius, font, or shadow literals; check
  the result in both skins. They reach the editor only through `context.tsx` (strings, element
  states): never import a Kit Harness Protocol package or anything kit-specific.
- **An icon prop is an `IconComponent`**, so a kit may pass Tessera icons or lucide-react icons.
  Components take their own icons from `@kition/tessera/icons`.
- **Theme tokens belong to the Kit Harness Protocol.** Adding, renaming, or removing a token
  marked `khp` starts as a proposal to the protocol, not as a pull request here.
- **The brand purple belongs to Kition.** Paper, the default skin, has the primary purple
  `#5645d4`, white and light-neutral surfaces, an 8px control radius and a 12px card radius; no
  kit brand color uses that purple. kition-base's kit-editor takes the tokens from Tessera's
  stylesheet and declares none of its own (`pnpm check:consumers` checks it).
- **Keep what kits rely on**: `kui-` class names, exported names, and props. A change that
  breaks one is listed in `CHANGELOG.md` under **Changed**, with how to move.
- **Accessibility**: every control has a label, works from the keyboard, and shows focus; every
  skin holds WCAG AA contrast (the token tests check it).

### Docs pages and demos

- A page says what the component is in one sentence, when to use it, and when not to (naming
  what to use instead).
- A demo is a complete file a reader can paste: a default export, imports only from
  `@kition/tessera` (its subpaths) and React, no site helpers except the `demo-*` layout classes.
- Props tables come from the JSDoc on the components' props: describe a prop where it is
  declared.
- Say only what is true of the code today, and mark a proposal as a proposal. Name other
  companies' products only in comparisons.
- Site chrome styles through the theme tokens, so the skin switch reskins every page; the home
  page's marketing sections may use their own colours. Every page has a real path and is
  prerendered: add a new page to `site/src/routes.ts`. After a change to the site, run
  `pnpm build:site`.

### Icons

Read [`docs/icon-style.md`](../docs/icon-style.md) first. An icon is paths on a 24 × 24 grid,
stroked at 1.5 with round caps and joins; names are lowercase kebab-case, `<object>-<variant>`
(`layer-add`, `keyframe-ease-in`). Do not use another company's product metaphor or name an icon
after a trademark. Add the drawing to `packages/icons/svg/`, list it in `icons.json`, and run
`pnpm build:icons`.

## Pull requests

1. Open an issue first for a new component or a change to an API, so the shape is agreed before
   the work.
2. Keep a pull request to one change. Add or update a test with it.
3. Run `pnpm check`; it must exit 0. Add an entry to `CHANGELOG.md` under **Unreleased**.
4. For a visual change, add screenshots in the Paper and the Graphite skin.

## Releasing (maintainers)

The npm package `@kition/tessera` and the two crates share one version. The
[Release workflow](workflows/release.yml) publishes the package to npm, and the
[Stage workflow](workflows/stage.yml) publishes a rehearsal of it to a stage scope
(`@kitionstage/tessera`). The npm archive contains `dist/`: compiled JavaScript, one file per
module, with type declarations (`pnpm build:packages`, `publishConfig.exports`). The package
builds before packing; source files, tests, and test helpers stay out of the archive.

Releases are published with npm [trusted publishing](https://docs.npmjs.com/trusted-publishers):
npm takes the workflow's identity in place of a token, and the package gets a provenance
attestation.

1. Set the version in `packages/package.json` and in `Cargo.toml`, and move the changelog's
   **Unreleased** entries under it. `pnpm release:dry` shows locally what would be published and
   tests the package outside the workspace. It creates a temporary archive without publishing or
   calling a publish command.
2. Push a tag `v<version>`. The workflow checks the tag against the package's version, runs the
   types, the tests and the pack check, and publishes the package. Running the workflow by hand
   without ticking **publish** is a dry run.

Set up once on npmjs.com, for `@kition/tessera` (**Settings → Trusted publishing → GitHub
Actions**): organization `KitionAI`, repository `kition-tessera`, workflow `release.yml`, no
environment, allowed action **npm publish**. A package has to exist on npm before it can be
given a trusted publisher, so its very first version is published by a maintainer (`npm login`,
then `pnpm release`).

By contributing you agree that your contribution is licensed under the
[Apache License 2.0](../LICENSE). Follow the [Code of Conduct](CODE_OF_CONDUCT.md), and
report security problems privately as the [security policy](SECURITY.md) says.
