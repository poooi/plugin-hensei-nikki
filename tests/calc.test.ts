import { describe, expect, it } from 'vitest'

import {
  countFleetShips,
  dataToThirdparty,
  deepEqual,
  getDetails,
  getHenseiDataByApi,
  getHenseiDataByCode,
  getLosDisplay,
  getShipExtraSlot,
  hasValidShip,
  isSavedFleetData,
  loadAccountRecords,
  parseCodeInput,
  transSavedData,
} from '../src/calc'

const emptyShip = { id: 0, lv: 0, saku: 0, soku: 0, slots: [] }

describe('saved conversion', () => {
  it('preserves empty, zero, legacy, and v4 records while ignoring v3', () => {
    const legacy = [[101, [0, -1], [200], [0], [0]]]
    const input = {
      empty: { version: 'poi-h-v1', fleets: [] },
      zero: { version: 'poi-h-v1', fleets: [[emptyShip]] },
      legacy: { version: 1, ships: legacy, tags: ['old', 'fleet'] },
      v3: { version: 3, ships: { version: 3 }, tags: [] },
      v4: {
        version: 4,
        ships: {
          version: 4,
          f1: {
            s1: {
              id: 101,
              lv: 40,
              items: {
                i1: { id: 200, rf: 0, mas: 0 },
                ix: { id: 300, rf: 2, mas: 0 },
              },
            },
          },
        },
        tags: [],
      },
    }
    const result = transSavedData(input)
    expect(result.empty).toEqual(input.empty)
    expect(result.zero).toEqual(input.zero)
    expect(result.legacy.note).toBe('old fleet')
    expect(result.v3).toBeUndefined()
    expect(result.v4.version).toBe('poi-h-v1')
    expect((result.v4.fleets as any)[0][0]).toEqual({
      id: 101,
      lv: 40,
      slots: [{ id: 200 }],
      ex: { id: 300, lv: 2 },
    })
  })

  it('preserves empty fleet positions in legacy and DeckBuilder records', () => {
    const ship = [101, [99, -1], [200], [4], [7]]
    const result = transSavedData({
      partial: { version: 1, ships: [[ship], [], [ship]] },
    })
    expect(result.partial.fleets).toEqual([
      [{ id: 101, lv: 99, slots: [{ id: 200, lv: 4, alv: 7 }] }],
      undefined,
      [{ id: 101, lv: 99, slots: [{ id: 200, lv: 4, alv: 7 }] }],
    ])

    const f2Only = JSON.stringify({
      version: 4,
      f2: { s1: { id: 101, lv: 50, items: { i1: { id: 200 } } } },
    })
    const parsed = parseCodeInput(f2Only)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.fleets.length).toBe(2)
      expect(parsed.fleets[0]).toBeUndefined()
      expect(parsed.fleets[1]?.[0]?.id).toBe(101)
      const reexported = dataToThirdparty(parsed.fleets)
      expect(reexported.f1).toEqual({})
      expect((reexported.f2 as any).s1.id).toBe(101)
    }
  })

  it('preserves partial poi-h-v1 records and rejects corrupt ones in strict account loader', () => {
    const record = {
      version: 'poi-h-v1',
      fleets: [null, { not: 'a fleet' }, [{ id: 101 }]],
    }
    expect(transSavedData({ partial: record }).partial).toBe(record)

    expect(() =>
      loadAccountRecords({
        valid: { version: 'poi-h-v1', fleets: [] },
        corrupt: { version: 'poi-h-v1', fleets: null },
      }),
    ).toThrow(/malformed or unsupported/)

    // Legacy v4 ship missing `id` but carrying items must fail strict account load.
    expect(() =>
      loadAccountRecords({
        old: {
          version: 4,
          ships: {
            version: 4,
            f1: { s1: { items: { i1: { id: 5 } } } },
          },
        },
      }),
    ).toThrow(/missing id/)
  })

  it('rejects oversized fleets and computes speed iteratively without stack overflow', () => {
    const hugeFleet = Array.from({ length: 150000 }, () => ({
      id: 1,
      slots: [],
      soku: 10,
    }))
    expect(
      isSavedFleetData({ version: 'poi-h-v1', fleets: [hugeFleet] }),
    ).toBe(false)
    expect(getDetails(hugeFleet, {}, {}, 100).soku).toBe('Fast')
  })

  it('preserves __proto__ titles using null-prototype record maps', () => {
    const raw = JSON.parse(
      '{"__proto__":{"version":"poi-h-v1","fleets":[],"note":"proto-safe"}}',
    )
    const loaded = loadAccountRecords(raw)
    expect(Object.keys(loaded)).toEqual(['__proto__'])
    expect(loaded['__proto__'].note).toBe('proto-safe')
    expect(JSON.stringify(loaded)).toContain('"__proto__"')
  })
})

describe('code and API conversions', () => {
  it('rejects malformed numeric fields like saku: { toString: null }', () => {
    const evil = {
      version: 'poi-h-v1',
      fleets: [[{ id: 1, slots: [], saku: { toString: null } }]],
    }
    expect(isSavedFleetData(evil as any)).toBe(false)
    expect(parseCodeInput(JSON.stringify(evil))).toEqual({
      ok: false,
      error: 'unsupportedFormat',
    })
    // Even if passed directly into getDetails, it must never throw.
    expect(() =>
      getDetails([{ id: 1, slots: [], saku: { toString: null } as any }], {}, {}, 100),
    ).not.toThrow()
  })

  it('parses legacy arrays, DeckBuilder v4, and rejects empty/unsupported payloads', () => {
    const legacy = JSON.stringify([[[101, [99, -1], [200], [4], [7]]]])
    expect(parseCodeInput(legacy)).toEqual({
      ok: true,
      fleets: [[{ id: 101, lv: 99, slots: [{ id: 200, lv: 4, alv: 7 }] }]],
    })
    expect(getHenseiDataByCode({ version: 4, f1: {} })).toEqual([])
    expect(parseCodeInput('not json')).toEqual({
      ok: false,
      error: 'invalidJson',
    })
    expect(parseCodeInput(JSON.stringify({ version: 3 }))).toEqual({
      ok: false,
      error: 'unsupportedFormat',
    })
    expect(parseCodeInput(JSON.stringify({ version: 4, f1: {} }))).toEqual({
      ok: false,
      error: 'unsupportedFormat',
    })
  })

  it('preserves sparse equipment slot positions across DeckBuilder round-trip and FP calc', () => {
    const input = {
      version: 4,
      f1: {
        s1: {
          id: 1,
          items: { i2: { id: 7 }, i5: { id: 7 } },
        },
      },
    }
    const parsed = parseCodeInput(JSON.stringify(input))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return

    const ship = parsed.fleets[0]?.[0]
    expect(ship?.slots).toEqual([null, { id: 7 }, null, null, { id: 7 }])

    const equips = {
      7: { api_baku: 0, api_houk: 0, api_houm: 0, api_saku: 0, api_type: [0, 0, 6, 6], api_tyku: 10 },
    }
    const ships = { 1: { api_maxeq: [36, 4, 0, 0, 1] } }
    // slot 1 has size 36 (empty), slot 2 has size 4 (sqrt(4)*10 = 20), slot 5 has size 1 (sqrt(1)*10 = 10)
    const details = getDetails([ship!], equips, ships, 100)
    expect(details.tyku.basic).toBe(30)

    const exported = dataToThirdparty(parsed.fleets)
    expect((exported.f1 as any).s1.items).toEqual({
      i2: { id: 7, rf: 0 },
      i5: { id: 7, rf: 0 },
    })
  })

  it('resolves API fleets, preserves slot gaps, and omits unresolved api_slot_ex', () => {
    const fleets = [[{ id: 1 }, { id: -1 }], [{ id: -1 }]]
    const ships = {
      1: {
        api_ship_id: 101,
        api_lv: 40,
        api_sakuteki: [12],
        api_soku: 10,
        api_slot: [-1, 2, -1],
        api_slot_ex: 3,
      },
    }
    const equips = {
      2: { api_slotitem_id: 202, api_level: 0, api_alv: 0 },
      3: { api_slotitem_id: 303, api_level: 4, api_alv: 2 },
    }
    expect(getHenseiDataByApi(fleets, ships, equips)).toEqual([
      [
        {
          id: 101,
          lv: 40,
          saku: 12,
          soku: 10,
          slots: [null, { id: 202, lv: 0 }],
          ex: { id: 303, lv: 4, alv: 2 },
        },
      ],
    ])

    // When expansion equip instance ID is missing, never emit it as master ID.
    const unresolved = getHenseiDataByApi([[{ id: 1 }]], ships, {})
    expect(unresolved[0]?.[0]?.ex).toBeUndefined()

    // Empty live fleets must not pass hasValidShip.
    const emptyRes = getHenseiDataByApi([[{ id: -1 }]], {}, {})
    expect(hasValidShip(emptyRes)).toBe(false)
  })

  it('exports DeckBuilder v4 safely on sparse fleets and includes ix', () => {
    const exported = dataToThirdparty([
      [
        undefined,
        {
          id: 101,
          lv: 50,
          slots: [{ id: 200, lv: 0, alv: 0 }],
          ex: { id: 300, lv: 6 },
        },
      ],
      [],
    ])
    expect(exported).toEqual({
      version: 4,
      f1: {
        s2: {
          id: 101,
          lv: 50,
          luck: -1,
          items: {
            i1: { id: 200, rf: 0 },
            ix: { id: 300, rf: 6 },
          },
        },
      },
      f2: {},
    })
  })
})

describe('calculations and helpers', () => {
  it('computes FP, LOS formulas, speed, and totalLv accurately', () => {
    const equips = {
      10: {
        api_baku: 0,
        api_houk: 0,
        api_houm: 0,
        api_saku: 4,
        api_type: [0, 0, 10, 9],
        api_tyku: 0,
      },
      11: {
        api_baku: 0,
        api_houk: 0,
        api_houm: 0,
        api_saku: 2,
        api_type: [0, 0, 12, 11],
        api_tyku: 0,
      },
    }
    const ships = { 101: { api_maxeq: [4, 16] } }
    const fleet = [
      {
        id: 101,
        lv: 99,
        saku: 6,
        soku: 10,
        slots: [
          { id: 10, lv: 0 },
          { id: 11, lv: 0 },
        ],
      },
    ]
    const details = getDetails(fleet, equips, ships, 0)
    expect(details.tyku).toEqual({ basic: 0, min: 0, max: 0 })
    expect(details.saku25).toEqual({ recon: 8, radar: 2, ship: 0, total: 10 })
    expect(details.saku33.total).toBe(16)
    expect(details.saku33x3.total).toBe(28)
    expect(details.saku33x4.total).toBe(34)
    expect(details.soku).toBe('Fast')
    expect(details.totalLv).toBe(99)
  })

  it('never throws or returns NaN on unknown master IDs', () => {
    const details = getDetails(
      [
        {
          id: 99999,
          lv: 1,
          saku: 0,
          soku: 5,
          slots: [{ id: 88888, lv: 3, alv: 7 }],
          ex: { id: 77777 },
        },
      ],
      {},
      {},
      100,
    )
    expect(Number.isFinite(details.tyku.max)).toBe(true)
    expect(Number.isFinite(details.saku33.total)).toBe(true)
    expect(Number.isFinite(details.saku25.total)).toBe(true)
    expect(Number.isFinite(details.saku25a.total)).toBe(true)
    expect(details.soku).toBe('Slow')
  })

  it('selects LOS display fallback order and handles helpers', () => {
    expect(
      getLosDisplay({
        saku33: { total: 0 },
        saku25: { total: 20 },
        saku25a: { total: 30 },
      }),
    ).toEqual({ value: 20, source: 'legacy' })
    expect(
      getLosDisplay({
        saku33: { total: undefined },
        saku25: { total: undefined },
        saku25a: { total: 30 },
      }),
    ).toEqual({ value: 30, source: 'fall' })
    expect(
      getLosDisplay({
        saku33: { total: undefined },
        saku25: { total: undefined },
        saku25a: { total: undefined },
      }),
    ).toBeUndefined()

    const legacyShip = {
      id: 1,
      slots: Object.assign([], { ex: { id: 55 } }),
    }
    expect(getShipExtraSlot(legacyShip)).toEqual({ id: 55 })
    expect(deepEqual({ a: 1, b: undefined }, { a: 1 })).toBe(true)
    expect(
      countFleetShips({
        version: 'poi-h-v1',
        fleets: [[{ id: 1, slots: [] }, undefined], []],
      }),
    ).toEqual({ fleets: 1, ships: 1 })
  })
})
