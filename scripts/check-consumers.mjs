#!/usr/bin/env node
/**
 * Checks Tessera's consumers in other repositories:
 *
 * - kition-base `packages/kit-editor/src/styles.css` imports `@kition/tessera/ui/styles.css` and
 *   declares no `:root` tokens of its own;
 * - a maintainer-supplied brand source checkout has the same kit icons and kit brand colors as
 *   Tessera.
 *
 * kition-base is a sibling checkout or selected through `KITION_BASE_DIR`.
 * Select brand sources explicitly through `KITION_DIR`. Missing sources fail the check.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const failures = []
const fail = (message) => failures.push(message)

function repo(env, name) {
  if (!process.env[env] && !name) {
    console.error(`set ${env} to the brand source checkout`)
    process.exit(1)
  }
  const dir = process.env[env] ? resolve(process.env[env]) : resolve(root, '..', name)
  if (!existsSync(dir)) fail(`${name ?? 'brand sources'} not found; set ${env}`)
  return dir
}

function compare(label, actual, expected) {
  if (actual === null) return fail(`${label}: block not found`)
  for (const [name, value] of Object.entries(expected)) {
    if (!(name in actual)) fail(`${label}: ${name} missing`)
    else if (actual[name] !== value) fail(`${label}: ${name} is ${actual[name]}, Tessera has ${value}`)
  }
  for (const name of Object.keys(actual)) if (!(name in expected)) fail(`${label}: ${name} is not a Tessera token`)
}

const base = repo('KITION_BASE_DIR', 'kition-base')
const styles = join(base, 'packages', 'kit-editor', 'src', 'styles.css')
if (existsSync(styles)) {
  const text = readFileSync(styles, 'utf8')
  // kit-editor takes the tokens through Tessera's stylesheet; it must not declare its own.
  if (!/@import\s+['"]@kition\/tessera\/ui\/styles\.css['"]/.test(text)) fail('kit-editor styles.css does not import @kition/tessera/ui/styles.css')
  else if (/(^|\n)\s*:root\s*(\[[^\]]*\])?\s*\{/.test(text.replace(/\/\*[\s\S]*?\*\//g, ''))) fail('kit-editor styles.css imports Tessera but still declares :root tokens')
} else if (existsSync(base)) fail(`${styles} not found`)

const brandSource = repo('KITION_DIR')

// The brand sources' kit icons and kit colors.
const kitDir = join(root, 'packages', 'icons', 'kit')
const kitionIcons = join(brandSource, 'public', 'kit-icons')
if (existsSync(kitionIcons)) {
  const ours = readdirSync(kitDir).filter((file) => file.endsWith('.svg')).sort()
  const theirs = readdirSync(kitionIcons).filter((file) => file.endsWith('.svg')).sort()
  for (const file of ours) {
    if (!theirs.includes(file)) fail(`brand kit icons: ${file} missing`)
    else if (readFileSync(join(kitionIcons, file), 'utf8') !== readFileSync(join(kitDir, file), 'utf8')) fail(`brand kit icons: ${file} differs from Tessera's`)
  }
  for (const file of theirs) if (!ours.includes(file)) fail(`brand kit icons: ${file} is not a Tessera kit icon`)
} else if (existsSync(brandSource)) fail('brand kit icon directory not found')
const kitionColors = join(brandSource, 'kits', 'kit-colors.json')
if (existsSync(kitionColors)) {
  const ours = JSON.parse(readFileSync(join(kitDir, 'colors.json'), 'utf8'))
  const theirs = JSON.parse(readFileSync(kitionColors, 'utf8'))
  const brands = (colors) => Object.fromEntries(Object.entries(colors).filter(([key]) => !key.startsWith('$')).flatMap(([kit, color]) => [[`${kit}.light`, color.light], [`${kit}.dark`, color.dark]]))
  compare('brand kit colors', brands(theirs), brands(ours))
} else if (existsSync(brandSource)) fail('brand kit colors not found')

if (failures.length > 0) {
  for (const message of failures) console.error(message)
  process.exit(1)
}
console.log("kit-editor takes Tessera's tokens; the brand sources match its kit icons and colors")
