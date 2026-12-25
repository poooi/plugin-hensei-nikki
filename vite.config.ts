import { defineConfig } from 'vite-plus'

// poi injects these host modules at runtime, so they have no file on disk.
// Tests resolve each to a unique virtual empty module so vi.mock can supply
// clean boundary stubs in Node and jsdom.
const POI_BOUNDARY_IDS = [
  'electron',
  'views/components/etc/icon',
  'views/components/etc/overlay',
  'views/components/etc/window-env',
  'views/create-store',
  'views/env-parts/i18next',
  'views/utils/selectors',
]

const VIRTUAL_PREFIX = '\0poi-boundary:'

const poiBoundaryResolver = {
  enforce: 'pre' as const,
  load(id: string) {
    if (id.startsWith(VIRTUAL_PREFIX)) {
      return 'export {}'
    }
    return null
  },
  name: 'test-only-poi-boundaries',
  resolveId(id: string) {
    if (process.env.VITEST && POI_BOUNDARY_IDS.includes(id)) {
      return VIRTUAL_PREFIX + id
    }
    return null
  },
}

export default defineConfig({
  pack: {
    entry: { index: 'src/index-src.ts' },
    outDir: '.',
    outExtensions: () => ({ js: '.js' }),
    format: ['cjs'],
    deps: {
      neverBundle: [
        // Bundling Blueprint freezes its `bpN-` class namespace at build time,
        // which then disagrees with the stylesheet poi loads. Leave host
        // libraries external so the plugin follows poi's runtime versions.
        '@blueprintjs/core',
        'electron',
        'i18next',
        'react',
        'react-dom',
        'react-i18next',
        'react-redux',
        'styled-components',
        'wanakana',
        'views/components/etc/icon',
        'views/components/etc/overlay',
        'views/components/etc/window-env',
        'views/create-store',
        'views/env-parts/i18next',
        'views/utils/selectors',
      ],
    },
    dts: false,
    clean: false,
    sourcemap: true,
    treeshake: true,
    minify: true,
    shims: false,
    target: false,
  },
  plugins: [poiBoundaryResolver],
  fmt: {
    ignorePatterns: ['shims/**', 'index.js', 'index.js.map'],
    printWidth: 80,
    semi: false,
    singleQuote: true,
    trailingComma: 'all',
  },
  lint: {
    ignorePatterns: [
      'shims/**',
      'index.js',
      'index.js.map',
      '.eslintrc.js',
      'assets/**',
      'components/**',
      'containers/**',
      'redux/**',
      'utils/**',
      'types/**',
      'test/**',
      'scripts/**',
      'index.tsx',
    ],
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['./tests/setup.ts'],
  },
})
