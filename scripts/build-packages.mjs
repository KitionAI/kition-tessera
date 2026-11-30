#!/usr/bin/env node
/**
 * Builds what npm gets (pnpm build:packages): `packages/dist/`, the compiled form of
 * `@kition/tessera`. In this repository, and for kits that link a checkout, the package is its
 * TypeScript source (`exports` in packages/package.json); `publishConfig.exports` points the
 * published package at `dist/` instead, so an app needs no special bundler set-up.
 *
 * The package has three parts, each a folder of packages/ and a subpath of the package:
 * tokens/ (`@kition/tessera/tokens`), icons/ (`@kition/tessera/icons`) and ui/
 * (`@kition/tessera/ui`). In `dist/`:
 *
 * - `<part>/`: the JavaScript, the CSS, and the files the part exports as they are (kit icons,
 *   locales, token JSON, the Lucide notices). esbuild bundles each entry as an ES module, sharing
 *   chunks between a part's entries (the icon data is in one place for `/icons`, `/icons/react`
 *   and `/icons/registry`) and leaving dependencies as imports.
 * - `types/<part>/src/`: the declarations, written by tsc for the three parts in one program
 *   (packages/tsconfig.build.json), so the paths tsc writes from one part to another hold.
 *
 * Then every import of another part (`@kition/tessera/icons/react` in `ui/Foo.js`) becomes a
 * relative path (`../icons/react.js`), by the package's published exports, so the package does
 * not import itself by name.
 */
import { execFileSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = join(root, 'packages')
const dist = join(pkg, 'dist')

/** Each part: its entries (as `exports` names them), the files compiled beside them, and the files it exports as they are. */
export const PARTS = [
  { dir: 'tokens', entries: ['index.ts'], copy: [['src/generated/tokens.css', 'tokens.css']], files: ['tokens'] },
  { dir: 'icons', entries: ['index.ts', 'react.ts', 'registry.ts'], copy: [], files: ['kit', 'icons.json', 'keywords.json', 'NOTICE', 'LICENSE-lucide'] },
  // Every module of the components is an entry, so the output keeps one file per module and a
  // bundler drops the components an app does not use (package.json `sideEffects`).
  { dir: 'ui', entries: ['index.ts', 'workspaceTree.ts'], modules: true, copy: [['src/styles.css', 'styles.css']], files: ['locales'] },
]

rmSync(dist, { recursive: true, force: true })
for (const { dir, entries, modules, copy, files } of PARTS) {
  const part = join(pkg, dir)
  const out = join(dist, dir)
  await build({
    absWorkingDir: part,
    entryPoints: (modules ? readdirSync(join(part, 'src')).filter((name) => /\.tsx?$/.test(name) && !/\.test\./.test(name) && name !== 'testElements.tsx') : entries).map((entry) => join('src', entry)),
    outdir: out,
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    jsx: 'automatic',
    // Everything a part imports by name stays an import: only its own source is bundled.
    packages: 'external',
    chunkNames: 'chunks/[name]-[hash]',
    sourcemap: true,
    logLevel: 'warning',
  })
  for (const [from, to] of copy) {
    mkdirSync(dirname(join(out, to)), { recursive: true })
    copyFileSync(join(part, from), join(out, to))
  }
  for (const file of files) cpSync(join(part, file), join(out, file), { recursive: true })
}

// Declarations: `./x.ts` imports are written as `./x.js`, so they resolve beside the JavaScript.
execFileSync(join(root, 'node_modules', '.bin', 'tsc'), ['-p', 'tsconfig.build.json'], { cwd: pkg, stdio: 'inherit' })

relink()
console.log('built packages/dist')

/**
 * Makes every import of another part relative: `@kition/tessera/icons/react` in `ui/Foo.js`
 * becomes `../icons/react.js`, where the package's published exports put that module.
 */
function relink() {
  const exports = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).publishConfig.exports

  /** Where a specifier's file is in dist/, by the published exports. */
  const target = (specifier, kind) => {
    const subpath = `.${specifier.slice('@kition/tessera'.length)}`
    let entry = exports[subpath]
    let star = ''
    if (!entry) {
      const key = Object.keys(exports).find((key) => key.endsWith('*') && subpath.startsWith(key.slice(0, -1)))
      if (!key) throw new Error(`${specifier} is not exported`)
      entry = exports[key]
      star = subpath.slice(key.length - 1)
    }
    const file = typeof entry === 'string' ? entry : kind === 'types' ? entry.types.replace(/\.d\.ts$/, '.js') : entry.default
    return file.replace('*', star).replace(/^\.\/dist\//, '')
  }

  const SELF = /(['"])(@kition\/tessera\/(?:tokens|icons|ui)(?:\/[^'"\s]*)?)\1/g
  for (const file of readdirSync(dist, { recursive: true })) {
    const path = join(dist, file)
    const from = posix.dirname(file.split(sep).join('/'))
    const kind = file.endsWith('.d.ts') ? 'types' : file.endsWith('.js') ? 'js' : file.endsWith('.css') ? 'css' : null
    if (!kind) continue
    const text = readFileSync(path, 'utf8')
    let next = text
    // Under moduleResolution node16 a relative import in a declaration needs the extension of
    // what it loads: `./ui` and `./ui.ts` become `./ui.js`.
    if (kind === 'types')
      next = next.replace(/((?:from|import\()\s*)(['"])(\.{1,2}\/[^'"]+)\2/g, (whole, before, quote, specifier) => {
        const base = specifier.replace(/\.tsx?$/, '')
        const at = join(dirname(path), base)
        const to = existsSync(`${at}.d.ts`) ? `${base}.js` : existsSync(join(at, 'index.d.ts')) ? `${base}/index.js` : null
        return to ? `${before}${quote}${to}${quote}` : whole
      })
    next = next.replace(SELF, (_, quote, specifier) => {
      const to = posix.relative(from, target(specifier, kind))
      return `${quote}${to.startsWith('.') ? to : `./${to}`}${quote}`
    })
    if (next !== text) writeFileSync(path, next)
  }
}
