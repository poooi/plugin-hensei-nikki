# Repository guide

## Conventions

- Use English for documentation, comments, and commit messages. Keep translations in `i18n/*.json` in their target languages.
- Follow strict TypeScript checks (`pnpm run check`) without weakening `tsconfig.json`.
- Keep internal styled-components props prefixed with `$` so they are never forwarded to the DOM.
- Keep poi host libraries (`@blueprintjs/core`, `electron`, `i18next`, `react`, `react-dom`, `react-i18next`, `react-redux`, `styled-components`, `wanakana`, and `views/*`) external in `vite.config.ts`.
- Do not reintroduce legacy dependencies (`lodash`, `fast-memoize`, `redux-observers`, `fs-extra`, `path-extra`, `sass`, `react-bootstrap`, `react-fontawesome`).

## Code map

- `src/index-src.ts`: poi plugin entry (`reactClass`, `reducer`, `pluginDidLoad`, `pluginWillUnload`).
- `src/calc.ts`: domain types, legacy / DeckBuilder v4 / API conversions, FP/LOS/speed/level calculations, and deep equality helper.
- `src/search.ts`: `wanakana`-powered substring/romaji/regex search across titles, notes, ships, and equipment.
- `src/file-writer.ts`: serialized async JSON writer using Node built-in `node:fs/promises`.
- `src/persistence.ts` & `src/lifecycle.ts`: account-scoped `${memberId}.json` persistence engine, supervisor, and reload-safe writer symbol.
- `src/redux.ts` & `src/selectors.ts`: pure immutable reducer, import merge logic, and memoized Redux selectors.
- `src/host.ts`: lazy Electron/poi clipboard, file dialog, JSON file I/O, external URL, and toast helpers.
- `src/views/`: Blueprint v6 + styled-components v6 interface with container-query responsiveness and inline SVG proficiency badges.
- `i18n/`: five self-contained translation bundles (`en-US`, `ja-JP`, `ko-KR`, `zh-CN`, `zh-TW`).
- `shims/`: TypeScript declarations for poi host modules and globals.
- `preview/`, `stories/`, `.storybook/`: Storybook preview and Playwright Chromium test scenarios.
- `tests/`: Vitest unit, jsdom integration, persistence, locale, console-contract, and release pipeline tests.
- `scripts/verify-package.mjs`: tarball manifest, externals, and controlled VM host/persistence lifecycle smoke test.
- `scripts/release/`: native pnpm release preparation, validation, packing, and publishing.

## Release conventions

- Use pnpm's native versioning (`pnpm change`, `pnpm version -r`, `pnpm lane`). Do not install the Changesets CLI.
- Never bump `package.json` version or edit `.changeset/ledger.yaml` or released `CHANGELOG.md` sections by hand.
- Ordinary PR merges never publish. Releases go through **Prepare release** -> generated Release PR -> **Publish release** (OIDC trusted publishing).
- Chromium stories must be silent on `console.warn` / `console.error` unless declared in `parameters.expectedConsole`.

## Commands

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run lint
pnpm test
pnpm run pack
pnpm run verify:package
pnpm run build-storybook
pnpm run test:browser
```
