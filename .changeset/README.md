# Change intents

This directory uses the changesets file format with pnpm 11.20's native release
tooling. Do not install or run the Changesets CLI: `pnpm change` writes these
files and `pnpm version -r` consumes them, records `.changeset/ledger.yaml`,
and updates `CHANGELOG.md`.

```sh
pnpm change --bump patch --summary "Fix DeckBuilder export for sparse fleets" poi-plugin-hensei-nikki
```

- Allowed bump types: `patch`, `minor`, `major`, or `none` (with an explanation).
- Package name: `poi-plugin-hensei-nikki`.
- Pure documentation and test changes do not require an intent.
- Do not edit or reuse existing intent files, `.changeset/ledger.yaml`, or
  released sections of `CHANGELOG.md`.

See [docs/releases.md](../docs/releases.md) for the full release lifecycle.
