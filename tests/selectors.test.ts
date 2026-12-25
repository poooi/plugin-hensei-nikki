import { describe, expect, it, vi } from 'vitest'

vi.mock('views/utils/selectors', () => ({
  constSelector: (state: any) => state?.const,
  basicSelector: (state: any) => state?.info?.basic,
  fleetsSelector: (state: any) => state?.info?.fleets,
  shipsSelector: (state: any) => state?.info?.ships,
  equipsSelector: (state: any) => state?.info?.equips,
  extensionSelectorFactory: (key: string) => (state: any) =>
    state?.ext?.[key]?._,
}))

import {
  pluginStateSelector,
  recordTitlesSelector,
  savedRecordsSelector,
  selectRecordByTitle,
  teitokuLevelSelector,
} from '../src/selectors'

describe('selectors', () => {
  it('returns defaults safely on empty host state', () => {
    expect(pluginStateSelector({})).toEqual({
      account: null,
      ready: false,
      loading: false,
      error: null,
      data: {},
    })
    expect(recordTitlesSelector({})).toEqual([])
    expect(teitokuLevelSelector({})).toBe(0)
  })

  it('reads plugin slice and records accurately', () => {
    const state = {
      info: { basic: { api_level: 120 } },
      ext: {
        'poi-plugin-hensei-nikki': {
          _: {
            account: '10',
            ready: true,
            loading: false,
            error: null,
            data: { main: { version: 'poi-h-v1', fleets: [] } },
          },
        },
      },
    }
    expect(savedRecordsSelector(state)).toEqual(
      state.ext['poi-plugin-hensei-nikki']._.data,
    )
    expect(recordTitlesSelector(state)).toEqual(['main'])
    expect(selectRecordByTitle(state, 'main')).toEqual({
      version: 'poi-h-v1',
      fleets: [],
    })
    expect(teitokuLevelSelector(state)).toBe(120)
  })
})
