import { describe, expect, it, vi } from 'vitest'

import { createRecordMap, setRecordEntry, type SavedDataRecords } from '../src/calc'
import {
  buildSearchIndex,
  createTextMatcher,
  filterSavedRecords,
  filterSearchIndex,
} from '../src/search'

const master = {
  $ships: {
    '101': { api_name: '長門改二' },
    '202': { api_name: '綾波改二' },
  },
  $equips: {
    '54': { api_name: '彩雲' },
    '129': { api_name: '熟練見張員' },
    '144': { api_name: '天山一二型(村田隊)' },
  },
}

const translations: Record<string, string> = {
  長門改二: 'Nagato Kai Ni',
  綾波改二: 'Ayanami Kai Ni',
  彩雲: 'Saiun',
  熟練見張員: 'Skilled Lookouts',
  '天山一二型(村田隊)': 'Tenzan Model 12 (Murata)',
}

const records: SavedDataRecords = {
  '5-5 Touch': {
    version: 'poi-h-v1',
    note: 'boss route',
    fleets: [
      [
        {
          id: 101,
          slots: [null, { id: 144 }],
          ex: { id: 129 },
        },
      ],
    ],
  },
  '3-5 Sweep': {
    version: 'poi-h-v1',
    note: 'carrier recon',
    fleets: [[{ id: 202, slots: [{ id: 54 }] }]],
  },
}

const tr = (key: string) => translations[key] ?? key

describe('search and precomputed index', () => {
  it('matches at index 0 (fixes legacy indexOf > 0 bug)', () => {
    expect(Object.keys(filterSavedRecords('長門', records, master, tr))).toEqual([
      '5-5 Touch',
    ])
    expect(Object.keys(filterSavedRecords('5-5', records, master, tr))).toEqual([
      '5-5 Touch',
    ])
    expect(Object.keys(filterSavedRecords('boss', records, master, tr))).toEqual([
      '5-5 Touch',
    ])
  })

  it('matches localized ship, equipment, and expansion slot names safely with sparse slots', () => {
    expect(
      Object.keys(filterSavedRecords('nagato', records, master, tr)),
    ).toEqual(['5-5 Touch'])
    expect(
      Object.keys(filterSavedRecords('lookouts', records, master, tr)),
    ).toEqual(['5-5 Touch'])
    expect(
      Object.keys(filterSavedRecords('murata', records, master, tr)),
    ).toEqual(['5-5 Touch'])
  })

  it('supports regex per candidate and respects user case sensitivity flags', () => {
    expect(
      Object.keys(filterSavedRecords('/^3-5/', records, master, tr)),
    ).toEqual(['3-5 Sweep'])

    // Exact anchored match against a translated ship name candidate.
    expect(
      Object.keys(filterSavedRecords('/^Nagato Kai Ni$/i', records, master, tr)),
    ).toEqual(['5-5 Touch'])
    // Without `i` flag, case mismatch must not match.
    expect(
      Object.keys(filterSavedRecords('/^nagato kai ni$/', records, master, tr)),
    ).toEqual([])

    const matcher = createTextMatcher('reppuu')
    expect(matcher(['烈風'])).toBe(false)
    expect(matcher(['れっぷう'])).toBe(true)
  })

  it('caches translations per unique ID across large record sets and filters fast', () => {
    const spy = vi.fn(tr)
    const big = createRecordMap()
    for (let i = 0; i < 300; i += 1) {
      setRecordEntry(big, `Fleet ${i}`, {
        version: 'poi-h-v1',
        note: i === 299 ? 'special target' : 'regular',
        fleets: [[{ id: 101, slots: [{ id: 144 }, { id: 54 }], ex: { id: 129 } }]],
      })
    }
    const index = buildSearchIndex(big, master, spy)
    // Only 1 ship + 3 equips translated despite 300 compositions!
    expect(spy).toHaveBeenCalledTimes(4)
    expect(filterSearchIndex(index, 'special target').map((e) => e.title)).toEqual([
      'Fleet 299',
    ])
  })
})
