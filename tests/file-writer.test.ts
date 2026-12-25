import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import FileWriter from '../src/file-writer'

const tempDirs: string[] = []

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

describe('FileWriter', () => {
  it('coalesces queued writes to the same path and leaves no temp files', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'hensei-fw-'))
    tempDirs.push(dir)
    const file = path.join(dir, 'nested', 'data.json')
    const writer = new FileWriter()

    let callbacks = 0
    writer.write(file, { step: 1 }, () => {
      callbacks += 1
    })
    writer.write(file, { step: 2 }, () => {
      callbacks += 1
    })
    writer.write(file, { step: 3 }, () => {
      callbacks += 1
    })
    await writer.drain()

    expect(callbacks).toBe(3)
    expect(JSON.parse(await fs.readFile(file, 'utf8'))).toEqual({ step: 3 })
    const entries = await fs.readdir(path.dirname(file))
    expect(entries).toEqual(['data.json'])
  })

  it('preserves existing target file when an atomic write fails and continues queue', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'hensei-fw-err-'))
    tempDirs.push(dir)
    const goodPath = path.join(dir, 'ok.json')
    await fs.writeFile(goodPath, JSON.stringify({ intact: true }))

    const writer = new FileWriter()
    let sawError = false
    const circular: Record<string, unknown> = {}
    circular.self = circular

    // JSON.stringify throws inside write path; original file must remain untouched.
    writer.write(goodPath, circular, (err) => {
      if (err) sawError = true
    })
    writer.write(path.join(dir, 'after.json'), { ok: true })
    await writer.drain()

    expect(sawError).toBe(true)
    expect(JSON.parse(await fs.readFile(goodPath, 'utf8'))).toEqual({
      intact: true,
    })
    expect(
      JSON.parse(await fs.readFile(path.join(dir, 'after.json'), 'utf8')),
    ).toEqual({ ok: true })
  })
})
