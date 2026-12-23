/**
 * The whole icon set stays out of the bundle every page loads. Each page draws a few icons from
 * `generated/icons.ts`, and the icon registry (the icons page, search, the home page's mosaic)
 * lists all of them. A bundler keeps a module in one file, so as one module the registry's use
 * put every icon into the entry. Here the registry reads its own copy, loaded with the registry,
 * and the shared module keeps only the icons the pages name.
 */
export function iconSetWithRegistry() {
  return {
    name: 'tessera-icon-set',
    apply: 'build',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!source.endsWith('/icons.ts') || !importer?.split('?')[0].endsWith('/icons/src/generated/registry.ts')) return null
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
      return resolved && { ...resolved, id: `${resolved.id}?registry` }
    },
  }
}
