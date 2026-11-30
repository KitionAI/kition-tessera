import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { TOKENS } from '@kition/tessera/tokens'

const here = dirname(fileURLToPath(import.meta.url))

describe('PreviewDialog', () => {
  it('never calls the engine itself: the kit injects the preview functions', () => {
    const source = readFileSync(join(here, 'PreviewDialog.tsx'), 'utf8')
    // Every import, static or dynamic, as TypeScript reads them.
    const imports = ts.preProcessFile(source, true, true).importedFiles.map((file) => file.fileName)
    expect(imports.sort()).toEqual(['./context', './ui', 'react'])
    expect(source).not.toMatch(/\brequire\s*\(|\bimport\s*\(/)
    expect(source).not.toMatch(/previewBegin|previewEnd|postMessage|Worker|\.call\(|\.run\(/)
  })
})

describe('styles', () => {
  const css = readFileSync(join(here, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

  it('fades a ribbon edge with an overlay, never a mask that would clip the popovers its menus open', () => {
    expect(css).not.toMatch(/mask(-image)?\s*:/)
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({ selectors: selectors.split(',').map((item) => item.trim()), body }))
    for (const edge of ['::before', '::after']) {
      const fade = rules.filter((rule) => rule.selectors.includes(`.kui-overflow-strip${edge}`))
      expect(fade.some((rule) => /pointer-events:\s*none/.test(rule.body))).toBe(true)
    }
  })

  it('takes its type sizes and small radii from the scale tokens', () => {
    expect(css).not.toMatch(/font-size:\s*(10|11|12|13|14|16|18|20)px/)
    expect(css).not.toMatch(/border-radius:\s*(2|4|6)px\s*;/)
    const defined = new Set<string>(TOKENS.map((token) => token.name))
    for (const [, name] of css.matchAll(/var\((--kui-(?:control|font-size|radius)-[\w-]+)\)/g)) expect(defined.has(name), name).toBe(true)
  })

  it('draws every size of the control scale for every control on it', () => {
    const selectors = (size: string) => [
      `.kui-button[data-size='${size}']`,
      `.kui-icon-button[data-size='${size}']`,
      `.kui-input[data-size='${size}']`,
      `.kui-select[data-size='${size}'] select`,
      `.kui-textarea[data-size='${size}']`,
      `.kui-checkbox[data-size='${size}']`,
      `.kui-radio[data-size='${size}']`,
      `.kui-combobox[data-size='${size}'] .kui-combobox-trigger`,
      `.kui-swatch-button[data-size='${size}']`,
      `.kui-number-field[data-size='${size}']`,
      `.kui-combo-input[data-size='${size}']`,
    ]
    // A control's default size is drawn by its plain rule.
    const plain = new Set([".kui-input[data-size='sm']", ".kui-select[data-size='sm'] select", ".kui-textarea[data-size='sm']", ".kui-combobox[data-size='sm'] .kui-combobox-trigger", ".kui-swatch-button[data-size='xs']", ".kui-combo-input[data-size='2xs']"])
    for (const size of ['3xs', '2xs', 'xs', 'sm', 'md', 'lg'] as const) {
      for (const selector of selectors(size)) if (!plain.has(selector)) expect(css.includes(selector), selector).toBe(true)
    }
  })

  it('gives a sized icon button no padding, so a small box does not squeeze its icon', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({ selectors: selectors.split(',').map((item) => item.trim()), body }))
    const sized = rules.filter((rule) => rule.selectors.includes('.kui-icon-button[data-size]'))
    expect(sized.some((rule) => /(^|;|\s)padding:\s*0\s*;/.test(rule.body))).toBe(true)
    // The unsized 28px box keeps the platform's padding: its 16px icon sits where it did.
    const plain = rules.filter((rule) => rule.selectors.includes('.kui-icon-button'))
    expect(plain.some((rule) => /(^|;|\s)padding\s*:/.test(rule.body))).toBe(false)
  })

  it('gives a menu its own text colour, so one opened inside an active tab does not take the tab’s', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({ selectors: selectors.split(',').map((item) => item.trim()), body }))
    expect(rules.some((rule) => rule.selectors.includes('.kui-popover') && /(^|;|\s)color:\s*var\(--kit-text\)/.test(rule.body))).toBe(true)
  })

  it('leaves a Sheet without a transform once it has slid in, so a menu inside it is placed in the window', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({ selectors: selectors.split(',').map((item) => item.trim()), body }))
    const shown = rules.filter((rule) => rule.selectors.includes('.kui-sheet[data-visible]'))
    expect(shown.length).toBeGreaterThan(0)
    for (const rule of shown) expect(rule.body).toMatch(/transform:\s*none/)
  })

  it('centres a Modal without a transform, so fixed-position content inside it is placed in the window', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({ selectors: selectors.split(',').map((item) => item.trim()), body }))
    const modal = rules.filter((rule) => rule.selectors.includes('.kui-modal'))
    expect(modal.length).toBeGreaterThan(0)
    for (const rule of modal) expect(rule.body).not.toMatch(/transform:/)
    // Only its opening animation moves it, and that ends at no transform.
    const opening = css.match(/@keyframes kui-modal-in\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
    expect(opening).not.toMatch(/translate\(-50%/)
    expect(opening).not.toMatch(/(^|\s)to\s*\{/)
  })

  it('takes the theme tokens from @kition/tessera/tokens', () => {
    expect(css.trimStart().startsWith("@import '@kition/tessera/tokens/tokens.css';")).toBe(true)
    expect(css).not.toMatch(/:root\s*\{/)
  })
})

describe('strings', () => {
  /** Every key a component reads (`t('key')`, `useStrings()('key')`), from the source as TypeScript reads it. */
  function keysRead() {
    const keys = new Map<string, string>()
    const unresolved: string[] = []
    for (const file of readdirSync(here).filter((name) => /\.tsx?$/.test(name) && !/\.test\./.test(name))) {
      const source = ts.createSourceFile(file, readFileSync(join(here, file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
      // Keys read through a variable come from the file's own constant lists of keys (`NAMES`, `LABEL_KEYS`).
      const lists = new Map<string, string[]>()
      source.forEachChild((node) => {
        if (!ts.isVariableStatement(node)) return
        for (const declaration of node.declarationList.declarations) {
          let value = declaration.initializer
          if (value && ts.isAsExpression(value)) value = value.expression
          if (ts.isIdentifier(declaration.name) && value && ts.isArrayLiteralExpression(value) && value.elements.every((element) => ts.isStringLiteral(element)))
            lists.set(declaration.name.text, value.elements.map((element) => (element as ts.StringLiteral).text))
        }
      })
      const visit = (node: ts.Node) => {
        const reader = ts.isCallExpression(node) && ((ts.isIdentifier(node.expression) && node.expression.text === 't') || (ts.isCallExpression(node.expression) && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'useStrings'))
        if (reader && node.arguments.length) {
          const add = (argument: ts.Expression) => {
            if (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument)) keys.set(argument.text, file)
            else if (ts.isConditionalExpression(argument)) {
              add(argument.whenTrue)
              add(argument.whenFalse)
            } else if (ts.isParenthesizedExpression(argument)) add(argument.expression)
            else if (lists.size) for (const list of lists.values()) for (const key of list) keys.set(key, file)
            else unresolved.push(`${file}: t(${argument.getText()})`)
          }
          add(node.arguments[0])
        }
        ts.forEachChild(node, visit)
      }
      visit(source)
    }
    return { keys, unresolved }
  }

  it('every key a component reads is in every shipped locale file', () => {
    const { keys, unresolved } = keysRead()
    // A key read through a variable must come from a constant list in its file, so this test sees it.
    expect(unresolved).toEqual([])
    expect(keys.size).toBeGreaterThan(50)
    const locales = readdirSync(join(here, '..', 'locales')).filter((name) => name.endsWith('.json'))
    expect(locales).toContain('en-US.json')
    for (const locale of locales) {
      const catalog = JSON.parse(readFileSync(join(here, '..', 'locales', locale), 'utf8')) as Record<string, string>
      const missing = [...keys].filter(([key]) => typeof catalog[key] !== 'string' || catalog[key] === '').map(([key, file]) => `${key} (${file})`)
      expect({ locale, missing }).toEqual({ locale, missing: [] })
    }
  })

  it('finds the keys read through a constant list and a ternary', () => {
    const { keys } = keysRead()
    for (const key of ['referenceTopLeft', 'referenceBottomRight', 'resizePanels', 'listExpand', 'listCollapse', 'levelMeter', 'transportControls']) expect(keys.has(key)).toBe(true)
  })
})

describe('licenses', () => {
  const root = join(here, '..', '..', '..')
  it('ships the license in the package, as the repository has it, so hosts list it in their notices', () => {
    const license = readFileSync(join(root, 'LICENSE'), 'utf8')
    const dir = join(root, 'packages')
    expect(readFileSync(join(dir, 'LICENSE'), 'utf8')).toBe(license)
    expect(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).files).toContain('LICENSE')
    // Icons drawn from Lucide carry Lucide's licenses, copied into dist/icons/ by the build.
    for (const file of ['NOTICE', 'LICENSE-lucide']) expect(readFileSync(join(dir, 'icons', file), 'utf8').length).toBeGreaterThan(0)
    expect(readFileSync(join(root, 'scripts', 'build-packages.mjs'), 'utf8')).toContain("'LICENSE-lucide'")
  })
})

describe('JSX', () => {
  // A host's bundler pre-bundles these sources with esbuild, which reads no tsconfig inside
  // node_modules: without the pragma it compiles JSX to React.createElement, and React is undefined.
  it('asks for the automatic JSX runtime in every component file', () => {
    const files = readdirSync(here).filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
    const missing = files.filter((file) => !readFileSync(join(here, file), 'utf8').startsWith('/** @jsxRuntime automatic */'))
    expect(missing).toEqual([])
  })
})
