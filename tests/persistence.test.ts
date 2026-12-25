import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { legacy_createStore } from 'redux'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  accountFilePath,
  createAccountSupervisor,
  normalizeMemberId,
} from '../src/persistence'
import { onDeleteData, onSaveData, PLUGIN_KEY, reducer } from '../src/redux'

const tempDirs: string[] = []

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

const createHostStore = (memberId: unknown = '101') => {
  const rootReducer = (
    state: any = {
      info: { basic: { api_member_id: memberId } },
      ext: {},
    },
    action: any,
  ) => {
    if (action.type === 'TEST/SET_MEMBER') {
      return {
        ...state,
        info: { basic: { api_member_id: action.memberId } },
      }
    }
    const current = state.ext[PLUGIN_KEY]?._
    const next = reducer(current, action)
    if (next !== current) {
      return {
        ...state,
        ext: { ...state.ext, [PLUGIN_KEY]: { _: next } },
      }
    }
    return state
  }
  return legacy_createStore(rootReducer)
}

const waitFor = async (predicate: () => boolean, timeout = 3000) => {
  const start = Date.now()
  while (!predicate()) {
    if (Date.now() - start > timeout) throw new Error('waitFor timed out')
    await new Promise((r) => setTimeout(r, 10))
  }
}

describe('persistence and account supervisor', () => {
  it('validates numeric member IDs and builds account paths safely', () => {
    expect(normalizeMemberId(12345)).toBe('12345')
    expect(normalizeMemberId(' 987 ')).toBe('987')
    expect(normalizeMemberId(undefined)).toBeNull()
    expect(normalizeMemberId('../evil')).toBeNull()
    expect(accountFilePath('/appdata', '123')).toBe(
      path.join('/appdata', 'hensei-nikki', '123.json'),
    )
    expect(accountFilePath('/appdata', 'bad')).toBeNull()
  })

  it('loads existing data, persists deleting last record, and stops after unload', async () => {
    const appData = await fs.mkdtemp(path.join(os.tmpdir(), 'hensei-pers-'))
    tempDirs.push(appData)
    const file = path.join(appData, 'hensei-nikki', '101.json')
    await fs.mkdir(path.dirname(file), { recursive: true })
    await fs.writeFile(
      file,
      JSON.stringify({
        alpha: { version: 'poi-h-v1', fleets: [], note: 'saved' },
      }),
    )

    const store = createHostStore('101')
    const supervisor = createAccountSupervisor({
      store,
      appDataPath: appData,
      isMain: true,
    })
    supervisor.start()

    await waitFor(() => store.getState().ext[PLUGIN_KEY]?._.ready === true)
    expect(store.getState().ext[PLUGIN_KEY]._.data.alpha.note).toBe('saved')

    store.dispatch(onDeleteData('alpha'))
    await new Promise((r) => setTimeout(r, 80))
    expect(JSON.parse(await fs.readFile(file, 'utf8'))).toEqual({})

    supervisor.stop()
    store.dispatch(
      onSaveData('after-stop', { version: 'poi-h-v1', fleets: [] }),
    )
    await new Promise((r) => setTimeout(r, 80))
    expect(JSON.parse(await fs.readFile(file, 'utf8'))).toEqual({})
  })

  it('blocks saving when account file is corrupt OR partially corrupt', async () => {
    const appData = await fs.mkdtemp(path.join(os.tmpdir(), 'hensei-corrupt-'))
    tempDirs.push(appData)
    const file = path.join(appData, 'hensei-nikki', '101.json')
    await fs.mkdir(path.dirname(file), { recursive: true })
    const partialCorrupt = JSON.stringify({
      valid: { version: 'poi-h-v1', fleets: [] },
      corrupt: { version: 'poi-h-v1', fleets: null },
    })
    await fs.writeFile(file, partialCorrupt)

    const onError = vi.fn()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const store = createHostStore('101')
    const supervisor = createAccountSupervisor({
      store,
      appDataPath: appData,
      isMain: true,
      onError,
    })
    supervisor.start()

    await waitFor(() => Boolean(store.getState().ext[PLUGIN_KEY]?._.error))
    expect(onError).toHaveBeenCalledTimes(1)
    expect(store.getState().ext[PLUGIN_KEY]._.ready).toBe(false)

    store.dispatch(onSaveData('x', { version: 'poi-h-v1', fleets: [] }))
    await new Promise((r) => setTimeout(r, 80))
    expect(await fs.readFile(file, 'utf8')).toBe(partialCorrupt)

    supervisor.stop()
    errorSpy.mockRestore()
  })

  it('switches account files cleanly when member ID changes', async () => {
    const appData = await fs.mkdtemp(path.join(os.tmpdir(), 'hensei-acct-'))
    tempDirs.push(appData)
    const dir = path.join(appData, 'hensei-nikki')
    await fs.mkdir(dir, { recursive: true })
    await fs.writeFile(
      path.join(dir, '1.json'),
      JSON.stringify({ one: { version: 'poi-h-v1', fleets: [] } }),
    )
    await fs.writeFile(
      path.join(dir, '2.json'),
      JSON.stringify({ two: { version: 'poi-h-v1', fleets: [] } }),
    )

    const store = createHostStore('1')
    const supervisor = createAccountSupervisor({
      store,
      appDataPath: appData,
      isMain: true,
    })
    supervisor.start()
    await waitFor(() => store.getState().ext[PLUGIN_KEY]?._.ready === true)
    expect(Object.keys(store.getState().ext[PLUGIN_KEY]._.data)).toEqual([
      'one',
    ])

    store.dispatch({ type: 'TEST/SET_MEMBER', memberId: '2' })
    await waitFor(
      () =>
        store.getState().ext[PLUGIN_KEY]?._.account === '2' &&
        store.getState().ext[PLUGIN_KEY]?._.ready === true,
    )
    expect(Object.keys(store.getState().ext[PLUGIN_KEY]._.data)).toEqual([
      'two',
    ])

    supervisor.stop()
  })

  it('stays read-only when isMain is false', async () => {
    const appData = await fs.mkdtemp(path.join(os.tmpdir(), 'hensei-nomain-'))
    tempDirs.push(appData)
    const store = createHostStore('101')
    const supervisor = createAccountSupervisor({
      store,
      appDataPath: appData,
      isMain: false,
    })
    supervisor.start()
    expect(supervisor.started).toBe(false)
    supervisor.stop()
  })
})
