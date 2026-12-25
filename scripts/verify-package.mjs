// Verifies the packed plugin tarball: manifest, compiled entry, resources,
// host externals whitelist, absence of legacy dependencies, and a controlled
// VM host + Redux store + account-scoped persistence lifecycle smoke test.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire, isBuiltin } from 'node:module'
import vm from 'node:vm'

const args = process.argv.slice(2)
const option = (name, fallback = undefined) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : fallback
}

const repo = process.cwd()
const packageDir = path.resolve(
  repo,
  option('--dir', path.join('.cache', 'packages')),
)
const repoRequire = createRequire(import.meta.url)
const redux = repoRequire('redux')
const { JSDOM } = repoRequire('jsdom')

const PACKAGE_NAME = 'poi-plugin-hensei-nikki'
const LOCALES = ['en-US', 'ja-JP', 'ko-KR', 'zh-CN', 'zh-TW']
const HOST_EXTERNALS_REQUIRED = [
  '@blueprintjs/core',
  'electron',
  'react',
  'react-i18next',
  'react-redux',
  'styled-components',
  'wanakana',
  'views/components/etc/icon',
  'views/components/etc/overlay',
  'views/create-store',
  'views/env-parts/i18next',
  'views/utils/selectors',
]
const ALLOWED_VIEWS = [
  'views/components/etc/icon',
  'views/components/etc/overlay',
  'views/components/etc/window-env',
  'views/create-store',
  'views/env-parts/i18next',
  'views/utils/selectors',
]
const FORBIDDEN_MODULES = [
  'react-bootstrap',
  'path-extra',
  'fs-extra',
  'react-fontawesome',
  'redux-observers',
  'fast-memoize',
  'lodash',
  'views/utils/file-writer',
]

const failures = []
const check = (condition, message) => {
  if (!condition) failures.push(message)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const waitFor = async (predicate, label, timeout = 5000) => {
  const start = Date.now()
  while (!predicate()) {
    if (Date.now() - start > timeout) throw new Error(`${label}: timed out`)
    await sleep(10)
  }
}

const readJsonSafe = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return undefined
  }
}

const findTarball = () => {
  if (!fs.existsSync(packageDir)) {
    throw new Error(`no tarball directory: ${packageDir}`)
  }
  const candidates = fs
    .readdirSync(packageDir)
    .filter((f) => new RegExp(`^${PACKAGE_NAME}-.*\\.tgz$`).test(f))
    .map((f) => ({ f, t: fs.statSync(path.join(packageDir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t)
  if (candidates.length === 0) {
    throw new Error(`no ${PACKAGE_NAME}-*.tgz in ${packageDir}`)
  }
  return path.join(packageDir, candidates[0].f)
}

const makeProxyStub = () => {
  let self
  const handler = {
    apply: () => makeProxyStub(),
    construct: () => makeProxyStub(),
    get: (_target, prop) => {
      if (prop === '__esModule') return true
      if (prop === 'default') return self
      if (prop === Symbol.toPrimitive || prop === 'toString') return () => ''
      return makeProxyStub()
    },
  }
  self = new Proxy(function () {}, handler)
  return self
}

const main = async () => {
  const sourceManifest = JSON.parse(
    fs.readFileSync(path.join(repo, 'package.json'), 'utf8'),
  )
  const tarball = findTarball()
  const workdir = path.join(repo, '.cache', 'verify', PACKAGE_NAME)
  fs.rmSync(workdir, { recursive: true, force: true })
  fs.mkdirSync(workdir, { recursive: true })
  execFileSync('tar', ['-xzf', tarball, '-C', workdir])
  const pkgRoot = path.join(workdir, 'package')
  const manifest = JSON.parse(
    fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8'),
  )

  check(
    manifest.name === sourceManifest.name,
    `name ${manifest.name} != source ${sourceManifest.name}`,
  )
  check(
    manifest.version === sourceManifest.version,
    `version ${manifest.version} != source ${sourceManifest.version}`,
  )
  check(manifest.main === 'index.js', `main is ${manifest.main}, expected index.js`)
  check(
    typeof manifest.poiPlugin?.title === 'string' &&
      typeof manifest.poiPlugin?.icon === 'string' &&
      JSON.stringify(manifest.poiPlugin) ===
        JSON.stringify(sourceManifest.poiPlugin),
    'poiPlugin metadata missing or changed',
  )

  for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    const deps = manifest[field] ?? {}
    check(
      !Object.values(deps).some(
        (v) => typeof v === 'string' && v.startsWith('workspace:'),
      ),
      `${field} references workspace:`,
    )
  }

  for (const entry of sourceManifest.files ?? []) {
    check(
      fs.existsSync(path.join(pkgRoot, entry)),
      `packaged file missing: ${entry}`,
    )
  }
  check(fs.existsSync(path.join(pkgRoot, 'README.md')), 'README.md missing')
  check(
    fs.existsSync(path.join(pkgRoot, 'CHANGELOG.md')) &&
      fs.readFileSync(path.join(pkgRoot, 'CHANGELOG.md'), 'utf8').trim().length >
        0,
    'CHANGELOG.md missing or empty',
  )

  for (const locale of LOCALES) {
    const file = path.join(pkgRoot, 'i18n', `${locale}.json`)
    check(fs.existsSync(file), `i18n/${locale}.json missing`)
    if (fs.existsSync(file)) {
      try {
        const bundle = JSON.parse(fs.readFileSync(file, 'utf8'))
        check(Object.keys(bundle).length > 0, `i18n/${locale}.json is empty`)
      } catch (error) {
        failures.push(`i18n/${locale}.json invalid: ${error.message}`)
      }
    }
  }

  const entryPath = path.join(pkgRoot, 'index.js')
  const entry = fs.readFileSync(entryPath, 'utf8')
  try {
    new vm.Script(entry, { filename: 'index.js' })
  } catch (error) {
    failures.push(`entry is not valid JavaScript: ${error.message}`)
  }

  const requires = [...entry.matchAll(/require\(['"]([^'"]+)['"]\)/g)].map(
    (m) => m[1],
  )
  for (const id of requires.filter((r) => r.startsWith('views/'))) {
    check(ALLOWED_VIEWS.includes(id), `unexpected host view require: ${id}`)
  }
  for (const id of HOST_EXTERNALS_REQUIRED) {
    check(requires.includes(id), `missing host external: ${id}`)
  }
  for (const id of FORBIDDEN_MODULES) {
    check(!requires.includes(id), `forbidden legacy require found: ${id}`)
  }

  // Controlled VM host + Redux lifecycle smoke test
  const appdata = fs.mkdtempSync(path.join(os.tmpdir(), 'poi-hensei-smoke-'))
  const accountFile = path.join(appdata, 'hensei-nikki', '101.json')
  fs.mkdirSync(path.dirname(accountFile), { recursive: true })
  fs.writeFileSync(
    accountFile,
    JSON.stringify({
      seeded: { version: 'poi-h-v1', fleets: [], note: 'hello' },
    }),
  )

  let pluginReducer
  const store = redux.createStore(
    (
      state = { ext: {}, info: { basic: { api_member_id: '101' } } },
      action,
    ) => {
      if (!pluginReducer) return state
      const current = state.ext?.[PACKAGE_NAME]?._
      const next = pluginReducer(current, action)
      if (next !== current) {
        return {
          ...state,
          ext: { ...state.ext, [PACKAGE_NAME]: { _: next } },
        }
      }
      return state
    },
  )

  const dom = new JSDOM('', { url: 'https://poi.test/' })
  const win = Object.assign(dom.window, {
    APPDATA_PATH: appdata,
    ROOT: appdata,
    config: { get: (_k, d) => d, set: () => undefined },
    isMain: true,
    language: 'en-US',
    toast: () => undefined,
  })

  const stubs = {}
  for (const id of [...ALLOWED_VIEWS, 'electron']) stubs[id] = makeProxyStub()
  stubs['views/utils/selectors'] = new Proxy(
    {
      extensionSelectorFactory: (key) => (state) => state?.ext?.[key]?._ ?? {},
    },
    {
      get: (target, prop) =>
        Object.prototype.hasOwnProperty.call(target, prop)
          ? target[prop]
          : makeProxyStub(),
    },
  )
  stubs['views/env-parts/i18next'] = {
    __esModule: true,
    default: { getFixedT: () => (key) => key },
    getFixedT: () => (key) => key,
  }
  stubs['views/create-store'] = { store }

  const allowedReal = [
    '@blueprintjs/core',
    'i18next',
    'react',
    'react-dom',
    'react-i18next',
    'react-redux',
    'reselect',
    'styled-components',
    'wanakana',
  ]

  const mod = { exports: {} }
  const sandbox = {
    Buffer,
    clearImmediate,
    clearInterval,
    clearTimeout,
    console,
    document: win.document,
    exports: mod.exports,
    module: mod,
    process: { ...process, env: { ...process.env, NODE_ENV: 'production' } },
    queueMicrotask,
    setImmediate,
    setInterval,
    setTimeout,
    TextDecoder,
    TextEncoder,
    URL,
    URLSearchParams,
    require: (id) => {
      if (isBuiltin(id)) return repoRequire(id)
      if (Object.prototype.hasOwnProperty.call(stubs, id)) return stubs[id]
      if (allowedReal.includes(id)) return repoRequire(id)
      throw new Error(`rejected require in VM smoke: ${id}`)
    },
    window: win,
  }
  sandbox.global = sandbox

  try {
    vm.createContext(sandbox)
    vm.runInContext(entry, sandbox, { filename: entryPath })

    for (const fn of [
      'reactClass',
      'reducer',
      'pluginDidLoad',
      'pluginWillUnload',
    ]) {
      check(
        typeof mod.exports[fn] === 'function',
        `expected exports.${fn} to be a function, got ${typeof mod.exports[fn]}`,
      )
    }

    pluginReducer = mod.exports.reducer
    mod.exports.pluginDidLoad()

    await waitFor(
      () => store.getState().ext?.[PACKAGE_NAME]?._.ready === true,
      'pluginDidLoad ready',
    )
    check(
      store.getState().ext[PACKAGE_NAME]._.data.seeded?.note === 'hello',
      'did not hydrate seeded account file',
    )

    store.dispatch({
      type: '@@HENSEI_SAVE_DATA',
      title: 'smoke-saved',
      fleets: { version: 'poi-h-v1', fleets: [], note: 'ok' },
    })
    await waitFor(
      () => readJsonSafe(accountFile)?.['smoke-saved']?.note === 'ok',
      'save after dispatch',
    )

    const snapshot = fs.readFileSync(accountFile, 'utf8')
    mod.exports.pluginWillUnload()
    store.dispatch({
      type: '@@HENSEI_SAVE_DATA',
      title: 'after-unload',
      fleets: { version: 'poi-h-v1', fleets: [] },
    })
    await sleep(60)
    check(
      fs.readFileSync(accountFile, 'utf8') === snapshot,
      'wrote to disk after pluginWillUnload',
    )
  } finally {
    if (typeof mod.exports.pluginWillUnload === 'function') {
      mod.exports.pluginWillUnload()
    }
    win.close()
    fs.rmSync(appdata, { recursive: true, force: true })
  }

  if (failures.length > 0) {
    console.error('Package verification FAILED:')
    for (const failure of failures) console.error(` - ${failure}`)
    process.exit(1)
  }

  console.log(`Package verification passed: ${PACKAGE_NAME} (${manifest.version})`)
}

main().catch((error) => {
  console.error('Package verification error:', error)
  process.exit(1)
})
