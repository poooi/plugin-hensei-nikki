import {
  createRecordMap,
  deepEqual,
  hasRecordKey,
  isRecord,
  setRecordEntry,
  transSavedData,
  type SavedDataRecord,
  type SavedDataRecords,
  type SavedFleetData,
} from './calc'

export const PLUGIN_KEY = 'poi-plugin-hensei-nikki'

export interface HenseiState {
  account: string | null
  ready: boolean
  loading: boolean
  error: string | null
  data: SavedDataRecords
}

export type LoadStartAction = {
  type: '@@poi-plugin-hensei-nikki@load-start'
  account: string | null
}

export type InitDataAction = {
  type: '@@poi-plugin-hensei-nikki@init'
  data: SavedDataRecords
}

export type ReadyAction = {
  type: '@@poi-plugin-hensei-nikki@ready'
}

export type LoadErrorAction = {
  type: '@@poi-plugin-hensei-nikki@load-error'
  error: string
}

export type SaveDataAction = {
  type: '@@HENSEI_SAVE_DATA'
  title: string
  fleets: SavedFleetData
  expectedAccount?: string | null
}

export type ReplaceRecordAction = {
  type: '@@HENSEI_REPLACE_RECORD'
  oldTitle: string
  newTitle: string
  note?: string
  expectedAccount?: string | null
}

export type ReplaceTitleAction = {
  type: '@@HENSEI_REPLACE_TITLE'
  oldTitle: string
  newTitle: string
  expectedAccount?: string | null
}

export type ReplaceNoteAction = {
  type: '@@HENSEI_REPLACE_NOTE'
  title: string
  note: string
  expectedAccount?: string | null
}

export type DuplicateDataAction = {
  type: '@@HENSEI_DUPLICATE_DATA'
  sourceTitle: string
  newTitle: string
  expectedAccount?: string | null
}

export type ImportFileAction = {
  type: '@@HENSEI_IMPORT_FILE'
  fileBuffer: unknown
  expectedAccount?: string | null
}

export type ApplyImportAction = {
  type: '@@HENSEI_APPLY_IMPORT'
  data: SavedDataRecords
  expectedAccount?: string | null
}

export type DeleteDataAction = {
  type: '@@HENSEI_DELETE_DATA'
  title: string
  expectedAccount?: string | null
}

export type HenseiAction =
  | LoadStartAction
  | InitDataAction
  | ReadyAction
  | LoadErrorAction
  | SaveDataAction
  | ReplaceRecordAction
  | ReplaceTitleAction
  | ReplaceNoteAction
  | DuplicateDataAction
  | ImportFileAction
  | ApplyImportAction
  | DeleteDataAction

export const initialState: HenseiState = {
  account: null,
  ready: false,
  loading: false,
  error: null,
  data: createRecordMap(),
}

export const onLoadStart = (account: string | null): LoadStartAction => ({
  type: '@@poi-plugin-hensei-nikki@load-start',
  account,
})

export const onInitData = (data: SavedDataRecords): InitDataAction => ({
  type: '@@poi-plugin-hensei-nikki@init',
  data,
})

export const onReady = (): ReadyAction => ({
  type: '@@poi-plugin-hensei-nikki@ready',
})

export const onLoadError = (error: string): LoadErrorAction => ({
  type: '@@poi-plugin-hensei-nikki@load-error',
  error,
})

export const onSaveData = (
  title: string,
  fleets: SavedFleetData,
  expectedAccount?: string | null,
): SaveDataAction => ({
  type: '@@HENSEI_SAVE_DATA',
  title,
  fleets,
  expectedAccount,
})

export const onReplaceRecord = (
  oldTitle: string,
  newTitle: string,
  note?: string,
  expectedAccount?: string | null,
): ReplaceRecordAction => ({
  type: '@@HENSEI_REPLACE_RECORD',
  oldTitle,
  newTitle,
  note,
  expectedAccount,
})

export const onSaveTitle = (
  oldTitle: string,
  newTitle: string,
  expectedAccount?: string | null,
): ReplaceTitleAction => ({
  type: '@@HENSEI_REPLACE_TITLE',
  oldTitle,
  newTitle,
  expectedAccount,
})

export const onSaveNote = (
  title: string,
  note: string,
  expectedAccount?: string | null,
): ReplaceNoteAction => ({
  type: '@@HENSEI_REPLACE_NOTE',
  title,
  note,
  expectedAccount,
})

export const onDuplicateData = (
  sourceTitle: string,
  newTitle: string,
  expectedAccount?: string | null,
): DuplicateDataAction => ({
  type: '@@HENSEI_DUPLICATE_DATA',
  sourceTitle,
  newTitle,
  expectedAccount,
})

export const onImportFile = (
  fileBuffer: unknown,
  expectedAccount?: string | null,
): ImportFileAction => ({
  type: '@@HENSEI_IMPORT_FILE',
  fileBuffer,
  expectedAccount,
})

export const onApplyImport = (
  data: SavedDataRecords,
  expectedAccount?: string | null,
): ApplyImportAction => ({
  type: '@@HENSEI_APPLY_IMPORT',
  data,
  expectedAccount,
})

export const onDeleteData = (
  title: string,
  expectedAccount?: string | null,
): DeleteDataAction => ({
  type: '@@HENSEI_DELETE_DATA',
  title,
  expectedAccount,
})

export interface ImportMergeResult {
  nextData: SavedDataRecords
  importedCount: number
  skippedCount: number
  error?: 'invalidFormat' | 'empty'
}

export function findFreeTitle(
  existing: SavedDataRecords,
  base: string,
): string {
  let suffix = 1
  while (hasRecordKey(existing, `${base}_${suffix}`)) {
    suffix += 1
  }
  return `${base}_${suffix}`
}

function getVariantBase(title: string): string {
  const match = /^(.*)_([1-9][0-9]*)$/.exec(title)
  return match ? match[1] : title
}

/**
 * Merges external records into `existing` in O(N) time when titles are distinct.
 * - Rejects empty titles so imported records remain selectable in the UI.
 * - When an incoming title does not already exist, inserts it directly without
 *   scanning unrelated `_N` siblings (making deduplication order-independent).
 * - Only when an exact title collides does it check all exact and `_N` variants
 *   (including gaps left after deleting `a_1` while `a_2` remains).
 */
export function mergeImportedRecords(
  existing: SavedDataRecords,
  rawImport: unknown,
): ImportMergeResult {
  if (!isRecord(rawImport)) {
    return {
      nextData: existing,
      importedCount: 0,
      skippedCount: 0,
      error: 'invalidFormat',
    }
  }
  const formatted = transSavedData(rawImport)
  const nextData = createRecordMap(existing)
  let importedCount = 0
  let skippedCount = 0
  let variantBuckets: Map<string, SavedDataRecord[]> | undefined

  const getVariants = (base: string): SavedDataRecord[] => {
    if (!variantBuckets) {
      variantBuckets = new Map<string, SavedDataRecord[]>()
      for (const key of Object.keys(nextData)) {
        const record = nextData[key]
        if (!record) continue
        const b = getVariantBase(key)
        let bucket = variantBuckets.get(b)
        if (!bucket) {
          bucket = []
          variantBuckets.set(b, bucket)
        }
        bucket.push(record)
        if (b !== key) {
          let exactBucket = variantBuckets.get(key)
          if (!exactBucket) {
            exactBucket = []
            variantBuckets.set(key, exactBucket)
          }
          exactBucket.push(record)
        }
      }
    }
    return variantBuckets.get(base) ?? []
  }

  const recordVariant = (key: string, record: SavedDataRecord) => {
    if (!variantBuckets) return
    const b = getVariantBase(key)
    let bucket = variantBuckets.get(b)
    if (!bucket) {
      bucket = []
      variantBuckets.set(b, bucket)
    }
    bucket.push(record)
    if (b !== key) {
      let exactBucket = variantBuckets.get(key)
      if (!exactBucket) {
        exactBucket = []
        variantBuckets.set(key, exactBucket)
      }
      exactBucket.push(record)
    }
  }

  for (const [title, record] of Object.entries(formatted)) {
    if (!record) continue
    if (!title.trim()) {
      skippedCount += 1
      continue
    }
    if (!hasRecordKey(nextData, title)) {
      setRecordEntry(nextData, title, record)
      recordVariant(title, record)
      importedCount += 1
      continue
    }
    if (getVariants(title).some((v) => deepEqual(v, record))) {
      skippedCount += 1
      continue
    }
    const targetTitle = findFreeTitle(nextData, title)
    setRecordEntry(nextData, targetTitle, record)
    recordVariant(targetTitle, record)
    importedCount += 1
  }

  if (importedCount === 0) {
    return {
      nextData: existing,
      importedCount: 0,
      skippedCount,
      error: 'empty',
    }
  }

  return { nextData, importedCount, skippedCount }
}

function canAcceptMutation(
  state: HenseiState,
  expectedAccount?: string | null,
): boolean {
  if (expectedAccount === undefined) return true
  return state.ready && state.account === expectedAccount
}

export function reducer(
  state: HenseiState = initialState,
  action: HenseiAction,
): HenseiState {
  switch (action.type) {
    case '@@poi-plugin-hensei-nikki@load-start':
      return {
        ...initialState,
        account: action.account,
        loading: action.account !== null,
      }
    case '@@poi-plugin-hensei-nikki@init':
      return {
        ...state,
        data: createRecordMap(action.data),
        loading: false,
        error: null,
      }
    case '@@poi-plugin-hensei-nikki@ready':
      return {
        ...state,
        ready: true,
        loading: false,
        error: null,
      }
    case '@@poi-plugin-hensei-nikki@load-error':
      return {
        ...state,
        ready: false,
        loading: false,
        error: action.error,
      }
    case '@@HENSEI_SAVE_DATA': {
      if (!canAcceptMutation(state, action.expectedAccount)) return state
      const nextData = createRecordMap(state.data)
      setRecordEntry(nextData, action.title, action.fleets)
      return { ...state, data: nextData }
    }
    case '@@HENSEI_REPLACE_RECORD': {
      if (!canAcceptMutation(state, action.expectedAccount)) return state
      if (!hasRecordKey(state.data, action.oldTitle)) return state
      const current = state.data[action.oldTitle]
      if (!current) return state
      if (
        action.oldTitle !== action.newTitle &&
        hasRecordKey(state.data, action.newTitle)
      ) {
        return state
      }
      const nextData = createRecordMap()
      const updatedRecord: SavedDataRecord =
        action.note === undefined
          ? current
          : { ...current, note: action.note }
      for (const key of Object.keys(state.data)) {
        if (key === action.oldTitle) {
          setRecordEntry(nextData, action.newTitle, updatedRecord)
        } else {
          setRecordEntry(nextData, key, state.data[key])
        }
      }
      return { ...state, data: nextData }
    }
    case '@@HENSEI_REPLACE_TITLE': {
      if (!canAcceptMutation(state, action.expectedAccount)) return state
      if (!hasRecordKey(state.data, action.oldTitle)) return state
      const current = state.data[action.oldTitle]
      if (!current) return state
      if (action.oldTitle === action.newTitle) return state
      if (hasRecordKey(state.data, action.newTitle)) return state
      const nextData = createRecordMap()
      for (const key of Object.keys(state.data)) {
        if (key === action.oldTitle) {
          setRecordEntry(nextData, action.newTitle, current)
        } else {
          setRecordEntry(nextData, key, state.data[key])
        }
      }
      return { ...state, data: nextData }
    }
    case '@@HENSEI_REPLACE_NOTE': {
      if (!canAcceptMutation(state, action.expectedAccount)) return state
      if (!hasRecordKey(state.data, action.title)) return state
      const current = state.data[action.title]
      if (!current) return state
      const nextData = createRecordMap(state.data)
      setRecordEntry(nextData, action.title, {
        ...current,
        note: action.note,
      })
      return { ...state, data: nextData }
    }
    case '@@HENSEI_DUPLICATE_DATA': {
      if (!canAcceptMutation(state, action.expectedAccount)) return state
      if (!hasRecordKey(state.data, action.sourceTitle)) return state
      if (hasRecordKey(state.data, action.newTitle)) return state
      const source = state.data[action.sourceTitle]
      if (!source) return state
      const nextData = createRecordMap(state.data)
      setRecordEntry(nextData, action.newTitle, structuredClone(source))
      return { ...state, data: nextData }
    }
    case '@@HENSEI_IMPORT_FILE': {
      if (!canAcceptMutation(state, action.expectedAccount)) return state
      const { nextData, importedCount } = mergeImportedRecords(
        state.data,
        action.fileBuffer,
      )
      if (importedCount === 0) return state
      return { ...state, data: nextData }
    }
    case '@@HENSEI_APPLY_IMPORT': {
      if (!canAcceptMutation(state, action.expectedAccount)) return state
      return { ...state, data: createRecordMap(action.data) }
    }
    case '@@HENSEI_DELETE_DATA': {
      if (!canAcceptMutation(state, action.expectedAccount)) return state
      if (!hasRecordKey(state.data, action.title)) return state
      const nextData = createRecordMap(state.data)
      delete nextData[action.title]
      return { ...state, data: nextData }
    }
    default:
      return state
  }
}
