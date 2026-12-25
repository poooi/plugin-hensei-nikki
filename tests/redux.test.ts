import { describe, expect, it } from 'vitest'

import { createRecordMap, setRecordEntry } from '../src/calc'
import {
  initialState,
  mergeImportedRecords,
  onDeleteData,
  onDuplicateData,
  onImportFile,
  onLoadStart,
  onReplaceRecord,
  onSaveData,
  onSaveNote,
  onSaveTitle,
  reducer,
} from '../src/redux'

describe('redux reducer and import merge', () => {
  it('updates records immutably and refuses conflicting renames', () => {
    const first = { version: 'poi-h-v1' as const, fleets: [], note: 'a' }
    const second = { version: 'poi-h-v1' as const, fleets: [], note: 'b' }

    let state = reducer(initialState, onSaveData('first', first))
    state = reducer(state, onSaveData('second', second))
    const beforeNote = state.data.first

    state = reducer(state, onSaveNote('first', 'updated'))
    expect(state.data.first.note).toBe('updated')
    expect(beforeNote.note).toBe('a')

    const unchanged = reducer(state, onSaveTitle('first', 'second'))
    expect(unchanged).toBe(state)

    state = reducer(state, onReplaceRecord('first', 'renamed', 'final'))
    expect(state.data.first).toBeUndefined()
    expect(state.data.renamed.note).toBe('final')

    state = reducer(state, onDuplicateData('renamed', 'renamed_1'))
    expect(state.data.renamed_1).toEqual(state.data.renamed)
    expect(state.data.renamed_1).not.toBe(state.data.renamed)
  })

  it('supports __proto__ as a composition title safely', () => {
    let state = reducer(
      initialState,
      onSaveData('a', { version: 'poi-h-v1', fleets: [], note: 'safe' }),
    )
    state = reducer(state, onReplaceRecord('a', '__proto__', 'safe-renamed'))
    expect(Object.keys(state.data)).toEqual(['__proto__'])
    expect(state.data['__proto__'].note).toBe('safe-renamed')
    expect(JSON.stringify(state.data)).toContain('"__proto__"')
  })

  it('deduplicates imports even when suffix gaps exist (a and a_2 present, a_1 deleted)', () => {
    const recA = {
      version: 'poi-h-v1' as const,
      fleets: [[{ id: 1, slots: [] }]],
      note: 'orig',
    }
    const recB = {
      version: 'poi-h-v1' as const,
      fleets: [[{ id: 2, slots: [] }]],
      note: 'dup-at-2',
    }
    const existing = createRecordMap()
    setRecordEntry(existing, 'a', recA)
    setRecordEntry(existing, 'a_2', recB)

    const merged = mergeImportedRecords(existing, { a: recB })
    expect(merged.importedCount).toBe(0)
    expect(merged.skippedCount).toBe(1)
    expect(merged.error).toBe('empty')
  })

  it('keeps distinct titles regardless of JSON key order and skips empty titles', () => {
    const rec = {
      version: 'poi-h-v1' as const,
      fleets: [[{ id: 1, slots: [] }]],
      note: 'same',
    }
    const orderA = mergeImportedRecords({}, { a_1: rec, a: rec })
    const orderB = mergeImportedRecords({}, { a: rec, a_1: rec })
    expect(Object.keys(orderA.nextData).sort()).toEqual(['a', 'a_1'])
    expect(Object.keys(orderB.nextData).sort()).toEqual(['a', 'a_1'])

    const emptyTitle = mergeImportedRecords({}, { '': rec })
    expect(emptyTitle.importedCount).toBe(0)
    expect(emptyTitle.error).toBe('empty')
  })

  it('preserves non-standard historical record note on lossless rename', () => {
    const historical = {
      version: 'poi-h-v1' as const,
      fleets: {} as unknown,
      note: 'keep-me',
    }
    let state = reducer(initialState, onLoadStart('acc-1'))
    state = reducer(state, {
      type: '@@poi-plugin-hensei-nikki@init',
      data: { old: historical },
    })
    state = reducer(state, { type: '@@poi-plugin-hensei-nikki@ready' })
    state = reducer(state, onReplaceRecord('old', 'renamed', undefined, 'acc-1'))
    expect(state.data.renamed.note).toBe('keep-me')
  })

  it('ignores stale or unready mutations when expectedAccount is provided', () => {
    let state = reducer(initialState, onLoadStart('account-2'))
    // Before ready, mutation with expectedAccount must be refused.
    const unready = reducer(
      state,
      onSaveData('premature', { version: 'poi-h-v1', fleets: [] }, 'account-2'),
    )
    expect(unready).toBe(state)

    state = reducer(state, { type: '@@poi-plugin-hensei-nikki@ready' })
    state = reducer(
      state,
      onSaveData('keep', { version: 'poi-h-v1', fleets: [] }, 'account-2'),
    )
    const afterStaleDelete = reducer(
      state,
      onDeleteData('keep', 'account-1'),
    )
    expect(afterStaleDelete).toBe(state)
    expect(afterStaleDelete.data.keep).toBeDefined()

    const afterStaleImport = reducer(
      state,
      onImportFile({ bad: { version: 'poi-h-v1', fleets: [] } }, 'account-1'),
    )
    expect(afterStaleImport).toBe(state)
  })
})
