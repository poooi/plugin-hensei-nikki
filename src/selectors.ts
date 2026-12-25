import { createSelector } from 'reselect'
import {
  basicSelector,
  constSelector,
  equipsSelector,
  extensionSelectorFactory,
  fleetsSelector,
  shipsSelector,
  type IState,
} from 'views/utils/selectors'

import { createRecordMap, type SavedDataRecords } from './calc'
import { initialState, PLUGIN_KEY, type HenseiState } from './redux'

const EMPTY_RECORDS: SavedDataRecords = createRecordMap()
const EMPTY_MAP: Record<string, any> = {}
const EMPTY_LIST: any[] = []

const rawExtensionSelector = extensionSelectorFactory(PLUGIN_KEY)

export const pluginStateSelector = createSelector(
  [rawExtensionSelector],
  (slice): HenseiState => {
    if (!slice || typeof slice !== 'object') return initialState
    return {
      account: slice.account ?? null,
      ready: Boolean(slice.ready),
      loading: Boolean(slice.loading),
      error: typeof slice.error === 'string' ? slice.error : null,
      data:
        slice.data && typeof slice.data === 'object'
          ? slice.data
          : EMPTY_RECORDS,
    }
  },
)

export const savedRecordsSelector = (state: IState): SavedDataRecords =>
  pluginStateSelector(state).data

export const recordTitlesSelector = createSelector(
  [savedRecordsSelector],
  (data): string[] => Object.keys(data),
)

export const constShipsSelector = (state: IState) =>
  constSelector(state)?.$ships ?? EMPTY_MAP

export const constShipTypesSelector = (state: IState) =>
  constSelector(state)?.$shipTypes ?? EMPTY_MAP

export const constEquipsSelector = (state: IState) =>
  constSelector(state)?.$equips ?? EMPTY_MAP

export const masterDataSelector = createSelector(
  [constShipsSelector, constShipTypesSelector, constEquipsSelector],
  ($ships, $shipTypes, $equips) => ({ $ships, $shipTypes, $equips }),
)

export const teitokuLevelSelector = (state: IState): number =>
  basicSelector(state)?.api_level ?? 0

export const liveFleetsSelector = (state: IState) =>
  fleetsSelector(state) ?? EMPTY_LIST

export const liveShipsSelector = (state: IState) =>
  shipsSelector(state) ?? EMPTY_MAP

export const liveEquipsSelector = (state: IState) =>
  equipsSelector(state) ?? EMPTY_MAP

export const selectRecordByTitle = (state: IState, title: string) =>
  savedRecordsSelector(state)[title]
