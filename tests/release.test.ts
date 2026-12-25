import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

import {
  changelogSection,
  classifyPath,
  commitReleasePlan,
  compareVersions,
  createReleasePlan,
  evaluateIntentCoverage,
  parseIntent,
  pnpmLaneVersion,
  publishDistTag,
  publishRelease,
  readManifest,
  runGit,
  runPnpm,
  validateReleasePr,
  workingTreeChanges,
} from '../scripts/release/lib.mjs'

const registryFixture = fileURLToPath(
  new URL('./fixtures/release-registry.mjs', import.meta.url),
)

const PKG = 'poi-plugin-hensei-nikki'
const roots: string[] = []
const servers: Array<ReturnType<typeof spawn>> = []

afterEach(() => {
  for (const server of servers.splice(0)) server.kill()
  for (const root of roots.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

const write = (file: string, contents: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, contents)
}

const PUBLISHED = {
  [PKG]: {
    '5.0.5': true,
    '6.0.0': true,
    '6.0.0-beta.0': true,
    '6.0.0-beta.1': true,
  },
  latest: { [PKG]: '5.0.5' },
}

const startRegistry = () =>
  new Promise<number>((resolve, reject) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hensei-reg-'))
    roots.push(dir)
    const dataFile = path.join(dir, 'published.json')
    fs.writeFileSync(dataFile, JSON.stringify(PUBLISHED))
    const server = spawn(process.execPath, [registryFixture, dataFile, '0'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    servers.push(server)
    let settled = false
    server.stdout.on('data', (chunk: Buffer) => {
      const match = /ready (\d+)/.exec(chunk.toString())
      if (match && !settled) {
        settled = true
        resolve(Number(match[1]))
      }
    })
    server.on('exit', (code) => {
      if (!settled) reject(new Error(`registry exited early (${code})`))
    })
  })

const makeRepo = (port: number) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hensei-rel-'))
  roots.push(root)
  write(
    path.join(root, 'package.json'),
    JSON.stringify({
      name: PKG,
      packageManager: 'pnpm@11.20.0',
      private: true,
      version: '5.0.5',
    }),
  )
  write(
    path.join(root, 'pnpm-workspace.yaml'),
    [
      'packages:',
      "  - '.'",
      'versioning:',
      '  changelog:',
      '    storage: repository',
      '',
    ].join('\n'),
  )
  write(
    path.join(root, '.npmrc'),
    [
      `registry=http://127.0.0.1:${port}/`,
      `store-dir=${path.join(root, '.pnpm-store').replaceAll('\\', '/')}`,
      '',
    ].join('\n'),
  )
  runPnpm(['install'], root)
  write(path.join(root, '.gitignore'), '.pnpm-store/\n')
  runGit(root, ['init', '-q'])
  runGit(root, ['config', 'user.name', 'Test Bot'])
  runGit(root, ['config', 'user.email', 'test@example.com'])
  runGit(root, ['add', '-A'])
  runGit(root, ['commit', '-q', '-m', 'init'])
  return root
}

describe('release intent rules', () => {
  it('classifies runtime, build, and exempt paths', () => {
    expect(classifyPath('src/views/index.tsx').kind).toBe('plugin')
    expect(classifyPath('i18n/en-US.json').kind).toBe('plugin')
    expect(classifyPath('package.json').kind).toBe('plugin')
    expect(classifyPath('tests/calc.test.ts').kind).toBe('exempt')
    expect(classifyPath('docs/releases.md').kind).toBe('exempt')
    expect(classifyPath('stories/hensei-nikki.stories.tsx').kind).toBe('exempt')
    expect(classifyPath('release-plan.json').kind).toBe('release-plan')
  })

  it('parses valid intents and rejects malformed ones', () => {
    const parsed = parseIntent(
      `---\n"${PKG}": minor\n---\n\nAdd DeckBuilder code import.\n`,
    )
    expect(parsed.packages).toEqual({ [PKG]: 'minor' })
    expect(parsed.summary).toBe('Add DeckBuilder code import.')

    expect(() =>
      parseIntent('---\n"other-pkg": patch\n---\n\nNope\n'),
    ).toThrow(/unknown package/)
    expect(() =>
      parseIntent(`---\n"${PKG}": patch\n---\n\n`),
    ).toThrow(/must not be empty/)
  })

  it('rejects frontmatter entries missing whitespace after colon', () => {
    expect(() =>
      parseIntent(`---\n${PKG}:patch\n---\n\nMissing space.\n`),
    ).toThrow(/malformed intent entry/)
  })

  it('validates top-level changesets only and rejects nested or readme files', async () => {
    const script = path.join(
      process.cwd(),
      'scripts',
      'release',
      'validate-changelog.mjs',
    )
    const runCheck = (root: string, base: string, head: string) =>
      new Promise<{ code: number; stderr: string }>((resolve) => {
        let stderr = ''
        const child = spawn(
          process.execPath,
          [script, '--repo', root, '--base', base, '--head', head],
          { stdio: ['ignore', 'pipe', 'pipe'] },
        )
        child.stderr.on('data', (chunk: Buffer) => {
          stderr += chunk.toString()
        })
        child.on('exit', (code) => {
          resolve({ code: code ?? 1, stderr })
        })
      })

    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hensei-cl-'))
    roots.push(root)
    write(path.join(root, 'src/calc.ts'), 'export const a = 1\n')
    runGit(root, ['init', '-q'])
    runGit(root, ['config', 'user.name', 'Test Bot'])
    runGit(root, ['config', 'user.email', 'test@example.com'])
    runGit(root, ['add', '-A'])
    runGit(root, ['commit', '-q', '-m', 'base'])
    const base = runGit(root, ['rev-parse', 'HEAD'])

    // 1. Nested intent must fail with coverage error.
    write(path.join(root, 'src/calc.ts'), 'export const a = 2\n')
    write(
      path.join(root, '.changeset/sub/nested.md'),
      `---\n"${PKG}": patch\n---\n\nNested should fail.\n`,
    )
    runGit(root, ['add', '-A'])
    runGit(root, ['commit', '-q', '-m', 'nested intent'])
    const nestedHead = runGit(root, ['rev-parse', 'HEAD'])
    const nestedRes = await runCheck(root, base, nestedHead)
    expect(nestedRes.code).toBe(1)
    expect(nestedRes.stderr).toMatch(/coverage is incomplete/i)

    // 2. Case-insensitive README.md must also be excluded from coverage.
    runGit(root, ['checkout', '-q', '-b', 'readme-case', base])
    write(path.join(root, 'src/calc.ts'), 'export const a = 3\n')
    write(
      path.join(root, '.changeset/ReadMe.md'),
      `---\n"${PKG}": patch\n---\n\nReadme should be ignored.\n`,
    )
    runGit(root, ['add', '-A'])
    runGit(root, ['commit', '-q', '-m', 'mixed-case readme'])
    const readmeHead = runGit(root, ['rev-parse', 'HEAD'])
    const readmeRes = await runCheck(root, base, readmeHead)
    expect(readmeRes.code).toBe(1)
    expect(readmeRes.stderr).toMatch(/coverage is incomplete/i)

    // 3. Valid top-level intent passes.
    runGit(root, ['checkout', '-q', '-b', 'valid-top', base])
    write(path.join(root, 'src/calc.ts'), 'export const a = 4\n')
    write(
      path.join(root, '.changeset/valid-top.md'),
      `---\n"${PKG}": patch\n---\n\nValid top-level intent.\n`,
    )
    runGit(root, ['add', '-A'])
    runGit(root, ['commit', '-q', '-m', 'valid intent'])
    const validHead = runGit(root, ['rev-parse', 'HEAD'])
    const validRes = await runCheck(root, base, validHead)
    expect(validRes.code).toBe(0)
  })

  it('evaluates coverage accurately', () => {
    expect(
      evaluateIntentCoverage({
        changedFiles: ['docs/releases.md'],
        intents: [],
      }).errors,
    ).toEqual([])

    expect(
      evaluateIntentCoverage({
        changedFiles: ['src/calc.ts'],
        intents: [],
      }).errors.length,
    ).toBe(1)

    expect(
      evaluateIntentCoverage({
        changedFiles: ['src/calc.ts'],
        intents: [
          {
            path: '.changeset/fix.md',
            packages: { [PKG]: 'patch' },
            summary: 'Fix calc',
          },
        ],
      }).errors,
    ).toEqual([])
  })
})

describe('version ordering and dist-tags', () => {
  it('orders semver prereleases properly', () => {
    expect(compareVersions('6.0.0-beta.0', '6.0.0-beta.1')).toBe(-1)
    expect(compareVersions('6.0.0-beta.9', '6.0.0-beta.10')).toBe(-1)
    expect(compareVersions('6.0.0-beta.1', '6.0.0')).toBe(-1)
  })

  it('chooses safe dist-tags for main and beta channels', () => {
    expect(
      publishDistTag({ channel: 'main', taggedVersion: '5.0.5', version: '6.0.0' }),
    ).toBe('latest')
    expect(
      publishDistTag({ channel: 'main', taggedVersion: '6.0.0', version: '5.0.6' }),
    ).toBe('previous')
    expect(
      publishDistTag({ channel: 'beta', taggedVersion: null, version: '6.0.0-beta.0' }),
    ).toBe('beta')
    expect(
      publishDistTag({
        channel: 'beta',
        taggedVersion: '6.0.0-beta.2',
        version: '6.0.0-beta.1',
      }),
    ).toBe('previous')
  })
})

describe('native pnpm lanes and Release PR validation', () => {
  it('supports single-package beta -> beta.1 -> main graduation', async () => {
    const port = await startRegistry()
    const repo = makeRepo(port)

    write(
      path.join(repo, '.changeset/major-one.md'),
      `---\n"${PKG}": major\n---\n\nFirst major feature.\n`,
    )
    runGit(repo, ['add', '-A'])
    runGit(repo, ['commit', '-q', '-m', 'intent one'])

    const base0 = runGit(repo, ['rev-parse', 'HEAD'])
    const step0 = pnpmLaneVersion({
      baseVersion: '5.0.5',
      channel: 'beta',
      repo,
    })
    expect(step0.changed).toBe(true)
    expect(step0.nextVersion).toBe('6.0.0-beta.0')
    const plan0 = createReleasePlan({
      baseCommit: base0,
      baseVersion: '5.0.5',
      changes: workingTreeChanges(repo),
      channel: 'beta',
      nextVersion: step0.nextVersion,
    })
    const head0 = commitReleasePlan({
      branch: 'release/beta-0',
      message: 'chore(release): beta.0',
      plan: plan0,
      repo,
    })
    expect(
      validateReleasePr({ base: base0, head: head0, repo }).plan.release.to,
    ).toBe('6.0.0-beta.0')

    write(
      path.join(repo, '.changeset/patch-two.md'),
      `---\n"${PKG}": patch\n---\n\nSecond fix.\n`,
    )
    runGit(repo, ['add', '-A'])
    runGit(repo, ['commit', '-q', '-m', 'intent two'])

    const step1 = pnpmLaneVersion({
      baseVersion: '6.0.0-beta.0',
      channel: 'beta',
      repo,
    })
    expect(step1.nextVersion).toBe('6.0.0-beta.1')
    runGit(repo, ['add', '-A'])
    runGit(repo, ['commit', '-q', '-m', 'beta.1'])

    const step2 = pnpmLaneVersion({
      baseVersion: '6.0.0-beta.1',
      channel: 'main',
      repo,
    })
    expect(step2.nextVersion).toBe('6.0.0')
    expect(readManifest(repo).version).toBe('6.0.0')

    const changelog = fs.readFileSync(path.join(repo, 'CHANGELOG.md'), 'utf8')
    const section = changelogSection(changelog, '6.0.0')
    expect(section).toContain('First major feature.')
    expect(section).toContain('Second fix.')
  }, 60_000)
})

describe('idempotent publish', () => {
  it('publishes when absent', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hensei-pub-'))
    roots.push(dir)
    const tarball = path.join(dir, `${PKG}-6.0.0.tgz`)
    fs.writeFileSync(tarball, 'fake-tarball-content')

    let publishedCount = 0
    let tagCount = 0
    let releaseCount = 0

    const first = await publishRelease({
      artifactsDir: dir,
      changelogFor: () => 'Release notes\n',
      ensureRelease: () => {
        releaseCount += 1
      },
      ensureTag: () => {
        tagCount += 1
      },
      publish: () => {
        publishedCount += 1
      },
      registryMetadata: async () => ({ state: 'absent' }),
      release: {
        dir: '.',
        from: '5.0.5',
        name: PKG,
        tag: `${PKG}@6.0.0`,
        to: '6.0.0',
      },
      target: 'a'.repeat(40),
    })

    expect(first.published).toBe(true)
    expect(publishedCount).toBe(1)
    expect(tagCount).toBe(1)
    expect(releaseCount).toBe(1)
  })
})
