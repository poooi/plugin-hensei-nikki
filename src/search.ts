import { isRomaji, toHiragana } from 'wanakana'

import {
  countFleetShips,
  createRecordMap,
  getShipExtraSlot,
  isSavedFleetData,
  setRecordEntry,
  type SavedDataRecords,
} from './calc'

export type TextMatcher = (candidates: readonly (string | undefined)[]) => boolean

export type TranslateFn = (key: string) => string

export interface SearchMasterData {
  $ships?: Record<string, { api_name?: string } | undefined>
  $equips?: Record<string, { api_name?: string } | undefined>
}

export interface SearchIndexEntry {
  title: string
  note: string
  fleetsCount: number
  shipsCount: number
  candidates: string[]
  searchLower: string
  searchHiragana: string
}

export const createTextMatcher = (query: string): TextMatcher => {
  const trimmed = query.trim()
  if (!trimmed) return () => true

  // Support /regex/flags syntax safely.
  if (trimmed.length >= 2 && trimmed.startsWith('/')) {
    const lastSlash = trimmed.lastIndexOf('/')
    if (lastSlash > 0) {
      const pattern = trimmed.slice(1, lastSlash)
      const flags = trimmed.slice(lastSlash + 1)
      if (/^[gimsuy]*$/.test(flags)) {
        try {
          const safeFlags = flags.replace(/g/g, '').replace(/y/g, '')
          const regex = new RegExp(
            pattern,
            safeFlags.includes('i') ? safeFlags : `${safeFlags}i`,
          )
          return (candidates) =>
            candidates.some((text) => Boolean(text && regex.test(text)))
        } catch {
          // Fall through to plain substring matching when regex is invalid.
        }
      }
    }
  }

  const lower = trimmed.toLowerCase()
  const hiragana = isRomaji(trimmed)
    ? toHiragana(trimmed, { IMEMode: true }).toLowerCase()
    : toHiragana(lower, { passRomaji: true }).toLowerCase()

  return (candidates) =>
    candidates.some((raw) => {
      if (!raw) return false
      const normalized = raw.toLowerCase()
      if (normalized.includes(lower)) return true
      if (hiragana) {
        const candidateHiragana = toHiragana(raw, {
          passRomaji: true,
        }).toLowerCase()
        if (candidateHiragana.includes(hiragana)) return true
      }
      return false
    })
}

function normalizePair(
  raw: string,
  translated: string,
): { names: string[]; lower: string; hiragana: string } {
  const names =
    translated && translated !== raw ? [raw, translated] : [raw]
  const lower = names.map((p) => p.toLowerCase()).join('\n')
  const hiragana = names
    .map((p) => toHiragana(p, { passRomaji: true }).toLowerCase())
    .join('\n')
  return { names, lower, hiragana }
}

/**
 * Builds a pre-normalized search index across all compositions. Translation
 * lookup and wanakana conversion are cached per unique ship/equip ID so
 * filtering per keystroke is pure substring/regex matching with zero
 * transliteration work on candidates.
 */
export function buildSearchIndex(
  data: SavedDataRecords,
  master: SearchMasterData,
  translateResource: TranslateFn,
): SearchIndexEntry[] {
  const $ships = master.$ships ?? {}
  const $equips = master.$equips ?? {}
  const shipCache = new Map<
    string,
    { names: string[]; lower: string; hiragana: string }
  >()
  const equipCache = new Map<
    string,
    { names: string[]; lower: string; hiragana: string }
  >()

  const getShipTokens = (id: string | number) => {
    const key = String(id)
    const cached = shipCache.get(key)
    if (cached) return cached
    const raw = $ships[key]?.api_name
    if (!raw) {
      const empty = { names: [], lower: '', hiragana: '' }
      shipCache.set(key, empty)
      return empty
    }
    const pair = normalizePair(raw, translateResource(raw))
    shipCache.set(key, pair)
    return pair
  }

  const getEquipTokens = (id: string | number) => {
    const key = String(id)
    const cached = equipCache.get(key)
    if (cached) return cached
    const raw = $equips[key]?.api_name
    if (!raw) {
      const empty = { names: [], lower: '', hiragana: '' }
      equipCache.set(key, empty)
      return empty
    }
    const pair = normalizePair(raw, translateResource(raw))
    equipCache.set(key, pair)
    return pair
  }

  const entries: SearchIndexEntry[] = []

  for (const [title, record] of Object.entries(data)) {
    const counts = countFleetShips(record)
    const note = isSavedFleetData(record) && record.note ? record.note : ''
    const candidates: string[] = [title]
    const lowerParts: string[] = [title.toLowerCase()]
    const hiraParts: string[] = [
      toHiragana(title, { passRomaji: true }).toLowerCase(),
    ]

    if (note) {
      candidates.push(note)
      lowerParts.push(note.toLowerCase())
      hiraParts.push(toHiragana(note, { passRomaji: true }).toLowerCase())
    }

    if (isSavedFleetData(record)) {
      const seenShips = new Set<string>()
      const seenEquips = new Set<string>()

      for (const fleet of record.fleets) {
        if (!fleet) continue
        for (const ship of fleet) {
          if (!ship) continue
          const shipKey = String(ship.id)
          if (!seenShips.has(shipKey)) {
            seenShips.add(shipKey)
            const tokens = getShipTokens(shipKey)
            if (tokens.lower) {
              candidates.push(...tokens.names)
              lowerParts.push(tokens.lower)
              hiraParts.push(tokens.hiragana)
            }
          }
          for (const slot of ship.slots) {
            if (!slot) continue
            const equipKey = String(slot.id)
            if (!seenEquips.has(equipKey)) {
              seenEquips.add(equipKey)
              const tokens = getEquipTokens(equipKey)
              if (tokens.lower) {
                candidates.push(...tokens.names)
                lowerParts.push(tokens.lower)
                hiraParts.push(tokens.hiragana)
              }
            }
          }
          const ex = getShipExtraSlot(ship)
          if (ex) {
            const exKey = String(ex.id)
            if (!seenEquips.has(exKey)) {
              seenEquips.add(exKey)
              const tokens = getEquipTokens(exKey)
              if (tokens.lower) {
                candidates.push(...tokens.names)
                lowerParts.push(tokens.lower)
                hiraParts.push(tokens.hiragana)
              }
            }
          }
        }
      }
    }

    entries.push({
      title,
      note,
      fleetsCount: counts.fleets,
      shipsCount: counts.ships,
      candidates,
      searchLower: lowerParts.join('\n'),
      searchHiragana: hiraParts.join('\n'),
    })
  }

  return entries
}

export function filterSearchIndex(
  index: readonly SearchIndexEntry[],
  query: string,
): readonly SearchIndexEntry[] {
  const trimmed = query.trim()
  if (!trimmed) return index

  if (trimmed.length >= 2 && trimmed.startsWith('/')) {
    const lastSlash = trimmed.lastIndexOf('/')
    if (lastSlash > 0) {
      const pattern = trimmed.slice(1, lastSlash)
      const flags = trimmed.slice(lastSlash + 1)
      if (/^[gimsuy]*$/.test(flags)) {
        try {
          const safeFlags = flags.replace(/g/g, '').replace(/y/g, '')
          const regex = new RegExp(pattern, safeFlags)
          return index.filter((entry) =>
            entry.candidates.some((candidate) => regex.test(candidate)),
          )
        } catch {
          // Fall through to plain substring matching when regex is invalid.
        }
      }
    }
  }

  const lower = trimmed.toLowerCase()
  const hiragana = isRomaji(trimmed)
    ? toHiragana(trimmed, { IMEMode: true }).toLowerCase()
    : toHiragana(lower, { passRomaji: true }).toLowerCase()

  return index.filter(
    (entry) =>
      entry.searchLower.includes(lower) ||
      (hiragana.length > 0 && entry.searchHiragana.includes(hiragana)),
  )
}

export function filterSavedRecords(
  keyword: string,
  data: SavedDataRecords,
  master: SearchMasterData,
  translateResource: TranslateFn,
): SavedDataRecords {
  if (!keyword.trim()) return createRecordMap(data)
  const index = buildSearchIndex(data, master, translateResource)
  const matched = filterSearchIndex(index, keyword)
  const filtered = createRecordMap()
  for (const entry of matched) {
    setRecordEntry(filtered, entry.title, data[entry.title])
  }
  return filtered
}
