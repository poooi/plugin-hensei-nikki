import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import {
  createRecordMap,
  isRecord,
  loadAccountRecords,
  type SavedDataRecords,
} from './calc'
import FileWriter, { type WriteCallback } from './file-writer'
import {
  onInitData,
  onLoadError,
  onLoadStart,
  onReady,
  PLUGIN_KEY,
  type HenseiState,
} from './redux'

const NUMERIC_MEMBER_ID = /^[0-9]{1,20}$/u

export const isEnoent = (error: unknown): boolean =>
  isRecord(error) && error.code === 'ENOENT'

export const normalizeMemberId = (value: unknown): string | null => {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? String(value) : null
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return NUMERIC_MEMBER_ID.test(trimmed) ? trimmed : null
  }
  return null
}

export const accountFilePath = (
  appDataPath: string,
  memberId: string,
): string | null => {
  const id = normalizeMemberId(memberId)
  if (!id || !appDataPath) return null
  return join(appDataPath, 'hensei-nikki', `${id}.json`)
}

export interface PersistenceStore {
  dispatch: (action: unknown) => unknown
  getState: () => any
  subscribe: (listener: () => void) => () => void
}

export interface PersistenceWriter {
  write: (filePath: string, data: unknown, callback?: WriteCallback) => void
  drain?: () => Promise<void>
}

export interface PersistenceOptions {
  dataPath: string
  writer?: PersistenceWriter
  readFile?: (filePath: string) => Promise<string>
  isMain?: boolean
  onError?: (error: unknown) => void
  onWriteError?: (error: unknown) => void
}

export interface Persistence {
  readonly started: boolean
  start: (store: PersistenceStore) => void
  stop: () => void
}

const selectSlice = (state: any): HenseiState | undefined => {
  const ext = state?.ext?.[PLUGIN_KEY]
  if (ext && typeof ext === 'object' && '_' in ext) {
    return ext._ as HenseiState
  }
  return state?.[PLUGIN_KEY] as HenseiState | undefined
}

export const createPersistence = (options: PersistenceOptions): Persistence => {
  const { dataPath } = options
  const reader =
    options.readFile ?? ((filePath: string) => readFile(filePath, 'utf8'))
  const writer = options.writer ?? new FileWriter()

  let store: PersistenceStore | undefined
  let unsubscribe: (() => void) | undefined
  let lastData: SavedDataRecords | undefined
  let generation = 0
  let started = false

  const reportReadError = (error: unknown) => {
    console.error(error instanceof Error ? error.stack ?? error.message : error)
    options.onError?.(error)
  }

  const reportWriteError = (error: unknown) => {
    console.error(error instanceof Error ? error.stack ?? error.message : error)
    if (options.onWriteError) {
      options.onWriteError(error)
    } else {
      options.onError?.(error)
    }
  }

  const subscribe = () => {
    if (!store || unsubscribe) return
    lastData = selectSlice(store.getState())?.data
    unsubscribe = store.subscribe(() => {
      if (!store) return
      const slice = selectSlice(store.getState())
      if (!slice?.ready) return
      if (slice.data === lastData) return
      lastData = slice.data
      writer.write(dataPath, slice.data, (error) => {
        if (error) reportWriteError(error)
      })
    })
  }

  const run = async (current: number) => {
    const isStale = () => current !== generation || !started
    await writer.drain?.()
    if (isStale()) return

    let loaded: SavedDataRecords = createRecordMap()
    try {
      const rawText = await reader(dataPath)
      if (isStale()) return
      const parsed: unknown = JSON.parse(rawText)
      loaded = loadAccountRecords(parsed)
    } catch (error) {
      if (isStale()) return
      if (isEnoent(error)) {
        loaded = createRecordMap()
      } else {
        reportReadError(error)
        const message =
          error instanceof Error ? error.message : 'Failed to load saved data'
        store?.dispatch(onLoadError(message))
        return
      }
    }

    if (isStale()) return
    store?.dispatch(onInitData(loaded))
    store?.dispatch(onReady())
    subscribe()
  }

  const start = (nextStore: PersistenceStore) => {
    if (started) return
    started = true
    store = nextStore
    const current = ++generation
    if (!(options.isMain ?? window.isMain)) {
      return
    }
    void run(current)
  }

  const stop = () => {
    if (!started) return
    started = false
    generation += 1
    unsubscribe?.()
    unsubscribe = undefined
    lastData = undefined
    store = undefined
  }

  return {
    get started() {
      return started
    },
    start,
    stop,
  }
}

export interface AccountSupervisorOptions {
  store: PersistenceStore
  appDataPath?: string
  writer?: PersistenceWriter
  readFile?: (filePath: string) => Promise<string>
  isMain?: boolean
  onError?: (error: unknown) => void
  onWriteError?: (error: unknown) => void
}

export interface AccountSupervisor {
  readonly started: boolean
  start: () => void
  stop: () => void
}

export const createAccountSupervisor = (
  options: AccountSupervisorOptions,
): AccountSupervisor => {
  let activeEngine: Persistence | undefined
  let activeMemberId: string | null = null
  let unsubscribe: (() => void) | undefined
  let started = false

  const getHostMemberId = (): string | null =>
    normalizeMemberId(options.store.getState()?.info?.basic?.api_member_id)

  const activate = (memberId: string | null): void => {
    if (activeEngine) {
      activeEngine.stop()
      activeEngine = undefined
    }
    activeMemberId = memberId
    options.store.dispatch(onLoadStart(memberId))

    if (memberId === null) return
    const appDataPath = options.appDataPath ?? window.APPDATA_PATH
    const dataPath = accountFilePath(appDataPath, memberId)
    if (dataPath === null) return

    const engine = createPersistence({
      dataPath,
      isMain: options.isMain,
      onError: options.onError,
      onWriteError: options.onWriteError,
      readFile: options.readFile,
      writer: options.writer,
    })
    activeEngine = engine
    engine.start(options.store)
  }

  const sync = (): void => {
    if (!started) return
    const next = getHostMemberId()
    if (next === activeMemberId) return
    activate(next)
  }

  return {
    get started() {
      return started
    },
    start: () => {
      if (started) return
      if (!(options.isMain ?? window.isMain)) return
      started = true
      unsubscribe = options.store.subscribe(sync)
      activate(getHostMemberId())
    },
    stop: () => {
      started = false
      unsubscribe?.()
      unsubscribe = undefined
      activeEngine?.stop()
      activeEngine = undefined
      activeMemberId = null
    },
  }
}
