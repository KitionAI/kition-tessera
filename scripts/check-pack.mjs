#!/usr/bin/env node
/**
 * Builds and packs `@kition/tessera` as `pnpm publish` would and checks the result: it holds its
 * README, its license files, and everything its `exports` point at; it leaves tests and source
 * out; it depends on no workspace package; and it never imports itself by name.
 *
 * Then it uses the packed package as an app would, from a folder outside the workspace: its
 * exports are the subpaths kits import (EXPORTS), Node resolves and loads every one of them and
 * draws components, Node loads the subpaths that need no React in an app without React,
 * TypeScript (`bundler` and `node16`) finds their types, and esbuild and Vite bundle an app that
 * takes one component and leave the others out. Nothing is published.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { build as viteBuild } from 'vite'

const NAME = '@kition/tessera'
/** Every subpath the package exports: the ones kits import. A change here is a change to its API. */
const EXPORTS = ['./tokens', './tokens/tokens.css', './tokens/tokens/*', './icons', './icons/react', './icons/registry', './icons/kit/*', './ui', './ui/styles.css', './ui/workspaceTree', './ui/locales/*']

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const pkg = join(root, 'packages')
const out = mkdtempSync(join(tmpdir(), 'tessera-pack-'))
const problems = []
const fail = (message) => problems.push(`${NAME}: ${message}`)

/** Every file under a folder, relative to it, with its size. */
function listFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const path = join(entry.parentPath, entry.name)
      return { file: path.slice(dir.length + 1).split('\\').join('/'), size: statSync(path).size }
    })
}

const kB = (bytes) => `${(bytes / 1024).toFixed(1)} kB`

/** The packed package: its manifest as packed, its unpacked folder, and its files. */
let packed

try {
  packed = pack()
  checkManifest(packed)
  await checkApp(packed)
} finally {
  rmSync(out, { recursive: true, force: true })
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

/** Packs packages/ as `pnpm publish` would (its prepack builds dist/) and unpacks the tarball. */
function pack() {
  const manifest = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'))
  execFileSync('pnpm', ['pack', '--pack-destination', out], { cwd: pkg, stdio: 'pipe' })
  const tarball = join(out, `${manifest.name.replace('@', '').replace('/', '-')}-${manifest.version}.tgz`)
  const files = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' }).split('\n').filter(Boolean).map((file) => file.replace(/^package\//, ''))
  const dir = join(out, 'unpacked')
  mkdirSync(dir, { recursive: true })
  execFileSync('tar', ['-xzf', tarball, '-C', dir, '--strip-components=1'])
  const sizes = listFiles(dir).sort((a, b) => b.size - a.size)
  const total = sizes.reduce((sum, { size }) => sum + size, 0)
  console.log(`${manifest.name}@${manifest.version}: ${files.length} files, ${statSync(tarball).size} bytes packed, ${total} bytes unpacked`)
  console.log(`  largest: ${sizes.slice(0, 5).map(({ file, size }) => `${file} ${kB(size)}`).join(', ')}`)
  return { manifest: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')), dir, files, tarball }
}

/** What is packed, and the packed package.json. */
function checkManifest({ manifest, files }) {
  for (const file of ['README.md', 'LICENSE', 'NOTICE', 'package.json', 'dist/icons/NOTICE', 'dist/icons/LICENSE-lucide']) if (!files.includes(file)) fail(`${file} is not packed`)
  for (const file of files) {
    if (/(^|\/)(test|tests|__tests__|testElements)([/.]|$)|\.(test|spec|testkit)\./.test(file)) fail(`test file packed: ${file}`)
    if (/(^|\/)src\//.test(file) && !file.startsWith('dist/types/')) fail(`unbuilt source packed: ${file}`)
    if (file.endsWith('.map')) {
      const map = JSON.parse(readFileSync(join(packed.dir, file), 'utf8'))
      for (const path of [map.sourceRoot, map.file, ...(map.sources ?? [])].filter(Boolean)) {
        if (/^(?:\/|[a-z]:[\\/]|file:)|(?:^|[/\\])(?:Users|home)[/\\]/i.test(path)) fail(`local path in ${file}`)
      }
    }
    // The package never imports itself by name: imports between its parts are relative.
    if (/\.(js|css|ts)$/.test(file) && /(?:from|import|@import)\s*\(?\s*['"]@kition\/tessera\//.test(readFileSync(join(packed.dir, file), 'utf8'))) fail(`${file} imports the package by name`)
  }
  // An export is a file, or `{ types, default }`: every file it names is packed.
  const targets = Object.entries(manifest.exports ?? {}).flatMap(([key, target]) => (typeof target === 'string' ? [[key, target]] : Object.values(target).map((file) => [key, file])))
  for (const [key, target] of targets) {
    const path = String(target).replace(/^\.\//, '')
    if (path.includes('*')) {
      const prefix = path.slice(0, path.indexOf('*'))
      if (!files.some((file) => file.startsWith(prefix))) fail(`exports["${key}"] matches no packed file`)
    } else if (!files.includes(path)) fail(`exports["${key}"] points at ${path}, which is not packed`)
  }
  for (const [key, target] of Object.entries(manifest.exports ?? {})) if (typeof target !== 'string' && !target.types) fail(`exports["${key}"] has no types`)
  if (JSON.stringify(Object.keys(manifest.exports ?? {}).sort()) !== JSON.stringify([...EXPORTS].sort())) fail(`exports ${Object.keys(manifest.exports ?? {}).join(', ')} are not ${EXPORTS.join(', ')}`)
  // No root export: an app imports a subpath.
  if (manifest.exports?.['.'] || manifest.main || manifest.types) fail('has a root export: import a subpath')
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies'])
    for (const [dependency, range] of Object.entries(manifest[field] ?? {})) {
      if (/^(workspace|link|file):/.test(range)) fail(`${field}.${dependency} is "${range}"`)
      if (dependency.startsWith('@kition/')) fail(`${field} names ${dependency}`)
    }
  // Every peer is optional: only /ui and /icons/react need React.
  const optional = Object.fromEntries(Object.keys(manifest.peerDependencies ?? {}).map((name) => [name, { optional: true }]))
  if (JSON.stringify(manifest.peerDependenciesMeta ?? {}) !== JSON.stringify(optional)) fail(`peerDependenciesMeta does not mark every peer (${Object.keys(optional).join(', ')}) optional, and only them`)
  if (JSON.stringify(manifest.sideEffects) !== JSON.stringify(['**/*.css'])) fail('sideEffects is not ["**/*.css"]')
  for (const field of ['description', 'license', 'repository', 'homepage', 'bugs', 'keywords']) if (!manifest[field]) fail(`package.json has no ${field}`)
  if (manifest.repository?.directory !== 'packages') fail('repository.directory is not packages')
  if (manifest.private) fail('package is private')
  if (manifest.publishConfig?.access !== 'public') fail('publishConfig.access is not public')
  if (manifest.license !== 'Apache-2.0') fail('package license is not Apache-2.0')
}

/**
 * An app outside the workspace: the packed package unpacked into its node_modules, and what it
 * depends on (React, Radix, cmdk) linked from this repository's install.
 */
function makeApp(folder) {
  const app = join(out, folder)
  const modules = join(app, 'node_modules')
  mkdirSync(join(modules, '@kition'), { recursive: true })
  cpSync(packed.dir, join(modules, '@kition', 'tessera'), { recursive: true })
  for (const dependency of ['react', 'react-dom', 'radix-ui', 'cmdk']) symlinkSync(join(pkg, 'node_modules', dependency), join(modules, dependency))
  symlinkSync(join(root, 'node_modules', '@types'), join(modules, '@types'))
  writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'app', private: true, type: 'module' }))
  return app
}

/** The package in an app: every subpath resolves, loads, type-checks and bundles. */
async function checkApp({ manifest, dir, files }) {
  const app = makeApp('app')

  // Node resolves every subpath (import.meta.resolve, as an app's import would): each module
  // export and every file a wildcard export matches; JSON and SVG files are the files of this
  // repository byte for byte. The root import is not exported.
  const specifiers = []
  for (const [key, target] of Object.entries(manifest.exports)) {
    const file = (typeof target === 'string' ? target : target.default).replace(/^\.\//, '')
    if (!key.includes('*')) specifiers.push({ specifier: `${NAME}${key.slice(1)}`, file })
    else for (const match of files.filter((name) => name.startsWith(file.slice(0, file.indexOf('*'))))) specifiers.push({ specifier: `${NAME}${key.slice(1).replace('*', match.slice(file.indexOf('*')))}`, file: match })
  }
  writeFileSync(join(app, 'specifiers.json'), JSON.stringify(specifiers.map(({ specifier }) => specifier)))
  writeFileSync(
    join(app, 'resolve.mjs'),
    `import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const resolved = {}
for (const specifier of JSON.parse(readFileSync('specifiers.json', 'utf8'))) {
  try { resolved[specifier] = fileURLToPath(import.meta.resolve(specifier)) } catch (error) { resolved[specifier] = null }
}
let root = 'resolved'
try { import.meta.resolve('@kition/tessera'); } catch (error) { root = error.code }
console.log(JSON.stringify({ resolved, root }))
`,
  )
  const { resolved, root: rootImport } = JSON.parse(execFileSync('node', ['resolve.mjs'], { cwd: app, encoding: 'utf8' }))
  if (rootImport !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') fail(`import '${NAME}' should fail with ERR_PACKAGE_PATH_NOT_EXPORTED, not ${rootImport}`)
  let same = 0
  for (const { specifier, file } of specifiers) {
    const path = resolved[specifier]
    if (!path) {
      fail(`${specifier} does not resolve`)
      continue
    }
    if (/\.(json|svg)$/.test(file)) {
      const [, part, rest] = /^dist\/(tokens|icons|ui)\/(.*)$/.exec(file) ?? []
      if (!part) fail(`${specifier} is not in a part's folder (${file})`)
      else if (!readFileSync(path).equals(readFileSync(join(pkg, part, rest)))) fail(`${specifier} is not packages/${part}/${rest}`)
      else same++
    }
  }
  console.log(`${NAME}: Node resolves all ${specifiers.length} files it exports (${same} JSON and SVG files byte for byte); the root import is not exported`)

  // Node loads every module subpath and draws components.
  const enUS = JSON.parse(readFileSync(join(root, 'packages', 'ui', 'locales', 'en-US.json'), 'utf8'))
  writeFileSync(
    join(app, 'run.mjs'),
    `import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Button, ColorPicker, NumberField, Combobox } from '@kition/tessera/ui'
import { validateTree } from '@kition/tessera/ui/workspaceTree'
import { Layers, toSvg } from '@kition/tessera/icons'
import { LayersIcon } from '@kition/tessera/icons/react'
import { ICON_NAMES, ICON_SEARCH, KIT_ICONS } from '@kition/tessera/icons/registry'
import { SKINS, skinTheme } from '@kition/tessera/tokens'
import enUS from '@kition/tessera/ui/locales/en-US.json' with { type: 'json' }
import paper from '@kition/tessera/tokens/tokens/skins/paper.tokens.json' with { type: 'json' }
import colors from '@kition/tessera/icons/kit/colors.json' with { type: 'json' }
const html = renderToStaticMarkup(createElement('div', null, createElement(Button, { variant: 'primary' }, createElement(LayersIcon, { size: 16 }), 'Save'), createElement(NumberField, { label: 'Opacity', value: 80, min: 0, max: 100, onChange() {} }), createElement(ColorPicker, { value: [86, 69, 212], onChange() {} })))
const checks = { button: html.includes('kui-button'), icon: html.includes('<svg'), svg: toSvg(Layers).startsWith('<svg'), icons: ICON_NAMES.length > 500 && ICON_SEARCH.trash.keywords.includes('delete'), kits: Object.keys(KIT_ICONS).length === 16 && Object.keys(colors).length > 0, skin: skinTheme('graphite').colorScheme === 'dark' && Object.keys(SKINS.paper.tokens).length === 15, tree: typeof validateTree === 'function', combobox: typeof Combobox === 'function', locale: Object.keys(enUS).length === ${Object.keys(enUS).length}, tokens: typeof paper === 'object' }
let rootImport = 'resolved'
try { await import('@kition/tessera') } catch (error) { rootImport = error.code }
if (rootImport !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') checks.rootImport = false
const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name)
if (failed.length) { console.error('failed: ' + failed.join(', ')); process.exit(1) }
`,
  )
  try {
    execFileSync('node', ['run.mjs'], { cwd: app, stdio: 'pipe' })
    console.log(`${NAME}: Node loads every subpath (modules and JSON) and draws components`)
  } catch (error) {
    fail(`does not run in Node: ${String(error.stderr ?? error).trim().split('\n').slice(0, 6).join(' | ')}`)
  }

  // React is an optional peer: in an app with the package and nothing else (no React, no
  // dependencies), Node loads the subpaths that do not draw with React.
  const bare = join(out, 'app-tessera-bare')
  cpSync(packed.dir, join(bare, 'node_modules', '@kition', 'tessera'), { recursive: true })
  writeFileSync(join(bare, 'package.json'), JSON.stringify({ name: 'app', private: true, type: 'module' }))
  writeFileSync(
    join(bare, 'run.mjs'),
    `let react = 'resolved'
try { await import('react') } catch (error) { react = error.code }
if (react !== 'ERR_MODULE_NOT_FOUND') { console.error('React is installed where the app should have none: ' + react); process.exit(1) }
const { SKINS } = await import('@kition/tessera/tokens')
const { Layers, toSvg } = await import('@kition/tessera/icons')
const { ICON_NAMES } = await import('@kition/tessera/icons/registry')
const { validateTree } = await import('@kition/tessera/ui/workspaceTree')
const checks = { tokens: Object.keys(SKINS.paper.tokens).length === 15, icons: toSvg(Layers).startsWith('<svg'), registry: ICON_NAMES.length > 500, tree: typeof validateTree === 'function' }
const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name)
if (failed.length) { console.error('failed: ' + failed.join(', ')); process.exit(1) }
`,
  )
  try {
    execFileSync('node', ['run.mjs'], { cwd: bare, stdio: 'pipe' })
    console.log(`${NAME}: without React installed, Node loads /tokens, /icons, /icons/registry and /ui/workspaceTree`)
  } catch (error) {
    fail(`/tokens, /icons, /icons/registry or /ui/workspaceTree needs React or a dependency: ${String(error.stderr ?? error).trim().split('\n').slice(0, 6).join(' | ')}`)
  }

  // TypeScript finds the types of every module subpath, under `bundler` and `node16`; the root
  // import is an error.
  writeFileSync(
    join(app, 'app.tsx'),
    `import { Button, IconButton, NumberField, type ButtonVariant, type IconComponent } from '@kition/tessera/ui'
import { validateTree, type WorkspaceNode } from '@kition/tessera/ui/workspaceTree'
import { LayersIcon } from '@kition/tessera/icons/react'
import { drawIcon, Layers, type IconData } from '@kition/tessera/icons'
import { ICON_NAMES } from '@kition/tessera/icons/registry'
import { SKINS, type SkinId } from '@kition/tessera/tokens'
const variant: ButtonVariant = 'primary'
const skin: SkinId = 'paper'
const icon: IconData = Layers
// An icon of the icons subpath is the icon type the components take: one module, not two.
const layers: IconComponent = LayersIcon
export const names: readonly string[] = ICON_NAMES
export const tree: WorkspaceNode | undefined = validateTree(null, new Set())
export const scheme: 'light' | 'dark' = SKINS[skin].colorScheme
export const draw = (ctx: CanvasRenderingContext2D) => drawIcon(ctx, icon, 0, 0, { size: 16 })
export const view = (
  <>
    <IconButton icon={layers} label="Layers" />
    <Button variant={variant} size="md"><LayersIcon size={16} /> Save</Button>
    <NumberField label="Opacity" value={80} min={0} max={100} onChange={(value: number) => void value} />
  </>
)
`,
  )
  writeFileSync(join(app, 'root.ts'), "export * from '@kition/tessera'\n")
  const base = { target: 'ES2022', lib: ['ES2022', 'DOM'], jsx: 'react-jsx', strict: true, noEmit: true, skipLibCheck: false, types: ['react'] }
  const tsc = (config, files) => {
    writeFileSync(join(app, 'tsconfig.json'), JSON.stringify({ compilerOptions: { ...base, ...config }, include: files }))
    try {
      execFileSync(join(root, 'node_modules', '.bin', 'tsc'), ['-p', 'tsconfig.json'], { cwd: app, stdio: 'pipe' })
      return ''
    } catch (error) {
      return String(error.stdout ?? error).trim() || 'failed'
    }
  }
  for (const [resolution, config] of [
    ['bundler', { module: 'ESNext', moduleResolution: 'Bundler' }],
    ['node16', { module: 'Node16', moduleResolution: 'Node16' }],
  ]) {
    const errors = tsc(config, ['app.tsx'])
    if (errors) fail(`types do not check under moduleResolution ${resolution}: ${errors.split('\n').slice(0, 6).join(' | ')}`)
    const rootErrors = tsc(config, ['root.ts'])
    if (!rootErrors.includes('TS2307')) fail(`TypeScript (${resolution}) resolves the root import`)
  }
  console.log(`${NAME}: TypeScript finds the types of every subpath under moduleResolution bundler and node16, with the packed declarations checked (skipLibCheck off)`)

  // A bundle that takes one button leaves the rest out (esbuild).
  const external = ['react', 'react-dom', 'react/jsx-runtime', 'radix-ui', 'cmdk']
  writeFileSync(join(app, 'one.mjs'), "import { Button } from '@kition/tessera/ui'\nconsole.log(Button)\n")
  const one = (await build({ absWorkingDir: app, entryPoints: ['one.mjs'], bundle: true, format: 'esm', platform: 'browser', write: false, external, logLevel: 'silent' })).outputFiles[0].text
  for (const absent of ['kui-curve', 'kui-level-meter', 'kui-workspace']) if (one.includes(absent)) fail(`a bundle that imports only Button also carries ${absent}`)
  if (one.includes('"a-arrow-down"')) fail('a bundle that imports only Button also carries the icon a-arrow-down')
  writeFileSync(join(app, 'icon.mjs'), "import { Layers } from '@kition/tessera/icons'\nimport { PenLineIcon } from '@kition/tessera/icons/react'\nconsole.log(Layers, PenLineIcon)\n")
  const icon = (await build({ absWorkingDir: app, entryPoints: ['icon.mjs'], bundle: true, format: 'esm', platform: 'browser', write: false, external, logLevel: 'silent' })).outputFiles[0].text
  if (icon.includes('"a-arrow-down"') || !icon.includes('"layers"')) fail('a bundle that imports two icons does not carry exactly those')
  console.log(`${NAME}: esbuild bundles one button in ${kB(one.length)} and two icons in ${kB(icon.length)}`)

  // The stylesheet, and its theme tokens through the relative import, with esbuild.
  writeFileSync(join(app, 'styles.mjs'), "import '@kition/tessera/ui/styles.css'\n")
  const styles = await build({ absWorkingDir: app, entryPoints: ['styles.mjs'], outdir: 'bundle', bundle: true, write: false, logLevel: 'silent' })
  const css = styles.outputFiles.find((file) => file.path.endsWith('.css'))?.text ?? ''
  if (!css.includes('--kit-primary:') || !css.includes('.kui-button')) fail('the CSS or its theme tokens were dropped from an esbuild bundle')

  // An app as kits build theirs: Vite (Rollup) with the stylesheet and one component.
  writeFileSync(join(app, 'main.js'), "import '@kition/tessera/ui/styles.css'\nimport { Button } from '@kition/tessera/ui'\nimport { LayersIcon } from '@kition/tessera/icons/react'\nconsole.log(Button, LayersIcon)\n")
  const vite = await viteBuild({ root: app, configFile: false, logLevel: 'silent', build: { write: false, minify: true, rollupOptions: { input: join(app, 'main.js'), external: [/^react(\/|-dom|$)/, /^radix-ui/, /^cmdk/] } } })
  const output = (Array.isArray(vite) ? vite[0] : vite).output
  const js = output.filter((file) => file.type === 'chunk').map((file) => file.code).join('')
  const viteCss = output.filter((file) => file.type === 'asset' && file.fileName.endsWith('.css')).map((file) => String(file.source)).join('')
  if (!viteCss.includes('--kit-primary:') || !viteCss.includes('.kui-button')) fail('the CSS or its theme tokens were dropped from a Vite bundle')
  if (js.includes('kui-curve') || js.includes('"a-arrow-down"')) fail('a Vite bundle that imports Button and one icon carries unused components or icons')
  console.log(`${NAME}: Vite bundles an app with the stylesheet and one button: ${kB(js.length)} JS, ${kB(viteCss.length)} CSS`)
}
