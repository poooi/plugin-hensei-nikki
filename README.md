# Composition Record (`poi-plugin-hensei-nikki`)

[![npm package][npm-badge]][npm]

Record, browse, import, and export fleet compositions in [poi](https://github.com/poooi/poi).

Created by [Rui](https://github.com/ruiii).

## Features

- Modern Blueprint v6 + styled-components v6 UI matching poi's dark, light, and vibrant themes with container-query responsiveness for narrow side panels and wide panes.
- Search compositions by title, note, ship name, or equipment name (supports localized names, raw Japanese names, romaji/hiragana via `wanakana`, and `/regex/flags`).
- Add compositions directly from live fleets (1–4) or by pasting `poi-h-v1`, DeckBuilder v4, or legacy array JSON with live preview.
- Full expansion slot (`ex` / DeckBuilder `ix`) capture, serialization, display, and export.
- Inline SVG aircraft proficiency badges (`alv` 1–7) and improvement levels (`★1`–`★10`).
- Fleet speed, total level, Fighter Power (Min / Max / Basic), and LOS (Formula 33 ×1 / ×3 / ×4 and Formula 2-5 Fall / Legacy) popovers.
- Safe account-scoped async persistence (`hensei-nikki/<memberId>.json`) preserving existing saved files, handling account switches cleanly, and preventing overwrites on load errors.
- Five complete locales: `en-US`, `ja-JP`, `ko-KR`, `zh-CN`, and `zh-TW`.

## Installation in poi

Open **Settings → Plugins** in poi, find **Composition record**, and click **Install**.
For manual installation, use **Install directly from npm** with `poi-plugin-hensei-nikki`.

## Development

Use the Node.js version in `.node-version` and the pnpm version pinned in `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run lint
pnpm test
pnpm run pack
pnpm run verify:package
pnpm run storybook        # interactive preview at http://localhost:6006
pnpm run build-storybook
pnpm run test:browser     # Playwright Chromium story suite
```

See [docs/browser-testing.md](docs/browser-testing.md) and [docs/releases.md](docs/releases.md) for testing and release details.

## Releases

Releases use pnpm 11.20's native versioning and lanes (`main` and `beta`). Record changes with `pnpm change`, run **Prepare release**, merge the validated Release PR, and let **Publish release** publish via npm trusted publishing (OIDC).

[npm-badge]: https://img.shields.io/npm/v/poi-plugin-hensei-nikki.svg?style=flat-square
[npm]: https://www.npmjs.org/package/poi-plugin-hensei-nikki
