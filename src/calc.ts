export type Identifier = number | string

export interface Slot {
  id: Identifier
  lv?: number | null
  alv?: number | null
}

export interface ExtraSlot {
  id: Identifier
  lv?: number | null
  alv?: number | null
}

export type SlotEntry = Slot | null | undefined

export interface SlotList extends Array<SlotEntry> {
  ex?: ExtraSlot
}

export interface FleetShip {
  id: Identifier
  lv?: number | null
  saku?: number | null
  soku?: number | null
  slots: SlotList
  ex?: ExtraSlot
}

export type Fleet = Array<FleetShip | null | undefined>

export interface SavedFleetData {
  version: 'poi-h-v1'
  fleets: Array<Fleet | null | undefined>
  note?: string
  tags?: string[]
}

export type UnknownRecord = Record<string, unknown>

export interface PassthroughSavedFleetData extends UnknownRecord {
  version: 'poi-h-v1'
  fleets: unknown
  note?: unknown
}

export type SavedDataRecord = SavedFleetData | PassthroughSavedFleetData
export type SavedDataRecords = Record<string, SavedDataRecord>

export interface EquipStatEntry {
  api_baku?: number
  api_houk?: number
  api_houm?: number
  api_saku?: number
  api_type?: number[]
  api_tyku?: number
}

export interface ShipStatEntry {
  api_maxeq?: number[]
}

export type EquipIndex = Record<string, EquipStatEntry | undefined>
export type ShipIndex = Record<string, ShipStatEntry | undefined>

export interface TykuResult {
  basic: number
  min: number
  max: number
}

export interface Saku25Result {
  recon: number
  radar: number
  ship: number
  total: number
}

export interface SakuFormulaResult {
  ship: number
  item: number
  teitoku: number
  total: number
}

export interface DetailsResult {
  tyku: TykuResult
  saku25: Saku25Result
  saku25a: SakuFormulaResult
  saku33: SakuFormulaResult
  saku33x3: SakuFormulaResult
  saku33x4: SakuFormulaResult
  soku: string | undefined
  totalLv: number
}

export interface LosFormula {
  total: number | null | undefined
}

export interface LosInputs {
  saku25: LosFormula
  saku25a: LosFormula
  saku33: LosFormula
}

export interface LosDisplay {
  value: number
  source: 'formula33' | 'legacy' | 'fall'
}

export type CodeParseResult =
  | { ok: true; fleets: Array<Fleet | undefined> }
  | { ok: false; error: 'invalidJson' | 'unsupportedFormat' }

const AIRCRAFT_EXP_TABLE = [0, 10, 25, 40, 55, 70, 85, 100, 121]
const AIRCRAFT_LEVEL_BONUS: Record<number, number[]> = {
  6: [0, 0, 2, 5, 9, 14, 14, 22, 22],
  7: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  8: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  11: [0, 1, 1, 1, 1, 3, 3, 6, 6],
  45: [0, 0, 2, 5, 9, 14, 14, 22, 22],
  47: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  48: [0, 0, 2, 5, 9, 14, 14, 22, 22],
  56: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  57: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  58: [0, 0, 0, 0, 0, 0, 0, 0, 0],
}

const SPEED_INTERPRETATION: Record<number, string> = {
  5: 'Slow',
  10: 'Fast',
  15: 'Fast+',
  20: 'Fastest',
}

/** Creates a null-prototype map safe for arbitrary titles such as `__proto__`. */
export function createRecordMap(
  source?: SavedDataRecords,
): SavedDataRecords {
  const map = Object.create(null) as SavedDataRecords
  if (source) {
    for (const key of Object.keys(source)) {
      const value = source[key]
      if (value !== undefined) {
        setRecordEntry(map, key, value)
      }
    }
  }
  return map
}

/** Defines an own enumerable property without triggering inherited setters like `__proto__`. */
export function setRecordEntry(
  target: SavedDataRecords,
  key: string,
  value: SavedDataRecord,
): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  })
}

export function hasRecordKey(target: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(target, key)
}

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isNullableFiniteNumber(value: unknown): value is number | null | undefined {
  return value === undefined || value === null || isFiniteNumber(value)
}

function isIdentifier(value: unknown): value is Identifier {
  return (
    (typeof value === 'number' && Number.isFinite(value)) ||
    typeof value === 'string'
  )
}

function requireRecord(value: unknown, label: string): UnknownRecord {
  if (!isRecord(value)) throw new TypeError(`${label} must be an object`)
  return value
}

function requireArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new TypeError(`${label} must be an array`)
  return value
}

function requireIdentifier(value: unknown, label: string): Identifier {
  if (!isIdentifier(value)) {
    throw new TypeError(`${label} must be an identifier`)
  }
  return value
}

function requireNumber(value: unknown, label: string): number {
  if (!isFiniteNumber(value)) {
    throw new TypeError(`${label} must be a finite number`)
  }
  return value
}

function isValidSlot(value: unknown): value is Slot {
  if (!isRecord(value)) return false
  return (
    isIdentifier(value.id) &&
    isNullableFiniteNumber(value.lv) &&
    isNullableFiniteNumber(value.alv)
  )
}

function isValidSlotOrEmpty(value: unknown): value is SlotEntry {
  return value === undefined || value === null || isValidSlot(value)
}

const MAX_FLEETS = 32
const MAX_SHIPS_PER_FLEET = 64
const MAX_SLOTS_PER_SHIP = 16

function isValidSlotList(value: unknown): value is SlotList {
  if (!Array.isArray(value) || value.length > MAX_SLOTS_PER_SHIP) return false
  if (!value.every(isValidSlotOrEmpty)) return false
  const maybeEx = (value as SlotList).ex
  return maybeEx === undefined || isValidSlot(maybeEx)
}

function isValidFleetShip(value: unknown): value is FleetShip {
  if (!isRecord(value)) return false
  return (
    isIdentifier(value.id) &&
    isNullableFiniteNumber(value.lv) &&
    isNullableFiniteNumber(value.saku) &&
    isNullableFiniteNumber(value.soku) &&
    isValidSlotList(value.slots) &&
    (value.ex === undefined || isValidSlot(value.ex))
  )
}

function isValidFleet(value: unknown): value is Fleet {
  return (
    Array.isArray(value) &&
    value.length <= MAX_SHIPS_PER_FLEET &&
    value.every(
      (ship) => ship === undefined || ship === null || isValidFleetShip(ship),
    )
  )
}

function isValidFleetCollection(
  value: unknown,
): value is Array<Fleet | null | undefined> {
  return (
    Array.isArray(value) &&
    value.length <= MAX_FLEETS &&
    value.every(
      (fleet) => fleet === undefined || fleet === null || isValidFleet(fleet),
    )
  )
}

function trimTrailingEmpty<T>(values: Array<T | null | undefined>): Array<T | null | undefined> {
  let end = values.length
  while (end > 0 && (values[end - 1] === undefined || values[end - 1] === null)) {
    end -= 1
  }
  return values.slice(0, end)
}

function trimTrailingEmptyFleets(
  fleets: Array<Fleet | null | undefined>,
): Array<Fleet | undefined> {
  let end = fleets.length
  while (end > 0) {
    const fleet = fleets[end - 1]
    if (fleet && fleet.some((ship) => Boolean(ship && ship.id))) break
    end -= 1
  }
  const result: Array<Fleet | undefined> = []
  for (let i = 0; i < end; i += 1) {
    const fleet = fleets[i]
    result.push(fleet ?? undefined)
  }
  return result
}

function range(length: number): number[] {
  return Array.from({ length }, (_, index) => index + 1)
}

function arrDepth(depth: number, value: unknown): number {
  return Math.max(
    depth,
    Array.isArray(value) ? value.reduce(arrDepth, 0) + 1 : 0,
  )
}

function clampAlv(value: number): number {
  if (value < 0) return 0
  if (value > 7) return 7
  return Math.floor(value)
}

function round2(value: number): number {
  return Number(value.toFixed(2))
}

function isAvailable(value: number | null | undefined): value is number {
  return isFiniteNumber(value)
}

function safeNum(value: unknown, fallback = 0): number {
  return isFiniteNumber(value) ? value : fallback
}

export function hasValidShip(
  fleets: ReadonlyArray<Fleet | null | undefined>,
): boolean {
  return fleets.some(
    (fleet) =>
      Array.isArray(fleet) &&
      fleet.some((ship) => Boolean(ship && ship.id)),
  )
}

export function deepEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true
  if (
    typeof left !== 'object' ||
    left === null ||
    typeof right !== 'object' ||
    right === null
  ) {
    return false
  }
  if (Array.isArray(left) !== Array.isArray(right)) return false
  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) return false
    for (let i = 0; i < left.length; i += 1) {
      if (!deepEqual(left[i], right[i])) return false
    }
    return true
  }
  const leftObj = left as UnknownRecord
  const rightObj = right as UnknownRecord
  const leftKeys = Object.keys(leftObj).filter((k) => leftObj[k] !== undefined)
  const rightKeys = Object.keys(rightObj).filter(
    (k) => rightObj[k] !== undefined,
  )
  if (leftKeys.length !== rightKeys.length) return false
  for (const key of leftKeys) {
    if (!hasRecordKey(rightObj, key)) return false
    if (!deepEqual(leftObj[key], rightObj[key])) return false
  }
  return true
}

/**
 * Returns the expansion slot from either the serializable `ship.ex` field or
 * legacy array-property `ship.slots.ex`.
 */
export function getShipExtraSlot(ship: FleetShip): ExtraSlot | undefined {
  if (ship.ex && isValidSlot(ship.ex)) return ship.ex
  if (ship.slots && isValidSlot(ship.slots.ex)) return ship.slots.ex
  return undefined
}

export function countFleetShips(record: SavedDataRecord | undefined): {
  fleets: number
  ships: number
} {
  if (!record || !isSavedFleetData(record)) {
    return { fleets: 0, ships: 0 }
  }
  let fleets = 0
  let ships = 0
  for (const fleet of record.fleets) {
    if (!fleet) continue
    const validShips = fleet.filter(
      (ship): ship is FleetShip => Boolean(ship && ship.id),
    )
    if (validShips.length > 0) {
      fleets += 1
      ships += validShips.length
    }
  }
  return { fleets, ships }
}

function oldSlots(
  ids: unknown[],
  levels: unknown[],
  aircraftLevels: unknown[],
): SlotList {
  if (!ids.length) return []
  return ids.map((id, index) => {
    const slot: Slot = { id: requireIdentifier(id, 'legacy slot id') }
    if (levels[index]) {
      slot.lv = requireNumber(levels[index], 'legacy slot level')
    }
    if (aircraftLevels[index]) {
      slot.alv = requireNumber(aircraftLevels[index], 'legacy aircraft level')
    }
    return slot
  })
}

function oldFleet(value: unknown[]): Fleet | undefined {
  if (!value.length) return undefined
  return value.map((rawShip) => {
    const ship = requireArray(rawShip, 'legacy ship')
    const level = requireArray(ship[1], 'legacy ship level')
    return {
      id: requireIdentifier(ship[0], 'legacy ship id'),
      lv: isFiniteNumber(level[0]) ? level[0] : null,
      slots: oldSlots(
        requireArray(ship[2], 'legacy slot ids'),
        requireArray(ship[3], 'legacy slot levels'),
        requireArray(ship[4], 'legacy aircraft levels'),
      ),
    }
  })
}

function oldVer(data: unknown[]): Array<Fleet | undefined> {
  const depth = arrDepth(0, data)
  const fleets: Array<Fleet | undefined> = []
  if (depth === 3) {
    fleets.push(oldFleet(data))
  } else if (depth === 4) {
    for (const fleet of data) {
      fleets.push(oldFleet(requireArray(fleet, 'legacy fleet')))
    }
  } else {
    throw new TypeError('unsupported legacy data depth')
  }
  return fleets
}

function parseThirdPartySlot(raw: UnknownRecord): Slot {
  const slot: Slot = { id: requireIdentifier(raw.id, 'third-party slot id') }
  if (raw.rf) slot.lv = requireNumber(raw.rf, 'third-party improvement')
  if (raw.rp) slot.alv = requireNumber(raw.rp, 'third-party proficiency')
  if (raw.mas) slot.alv = requireNumber(raw.mas, 'third-party proficiency')
  return slot
}

function newSlots(value: unknown, strict = false): { slots: SlotList; ex?: ExtraSlot } {
  const data = requireRecord(value, 'third-party items')
  // Preserve slot positions (i1..i5) so carrier slot sizes match equipment indices.
  const rawSlots: Array<Slot | null> = range(5).map((index) => {
    const raw = data[`i${index}`]
    if (raw === undefined || raw === null) return null
    if (isRecord(raw) && raw.id) {
      return parseThirdPartySlot(raw)
    }
    if (strict && isRecord(raw) && Object.keys(raw).length > 0) {
      throw new TypeError(`third-party slot i${index} is malformed`)
    }
    return null
  })
  const slots: SlotList = trimTrailingEmpty(rawSlots)
  let ex: ExtraSlot | undefined
  if (isRecord(data.ix) && data.ix.id) {
    ex = parseThirdPartySlot(data.ix)
  } else if (strict && isRecord(data.ix) && Object.keys(data.ix).length > 0) {
    throw new TypeError('third-party extra slot ix is malformed')
  }
  return { slots, ex }
}

function newFleet(value: unknown, strict = false): Fleet {
  const data = requireRecord(value, 'third-party fleet')
  const ships: Array<FleetShip | undefined> = range(7).map((index) => {
    const raw = data[`s${index}`]
    if (raw === undefined || raw === null) return undefined
    if (isRecord(raw) && Object.keys(raw).length > 0) {
      if (raw.id !== undefined) {
        const { slots, ex } = newSlots(raw.items, strict)
        const ship: FleetShip = {
          id: requireIdentifier(raw.id, 'third-party ship id'),
          lv: isFiniteNumber(raw.lv) ? raw.lv : null,
          slots,
        }
        if (ex) ship.ex = ex
        return ship
      }
      if (strict) {
        throw new TypeError(`third-party ship s${index} is missing id`)
      }
    }
    return undefined
  })
  return trimTrailingEmpty(ships)
}

function newVer(value: UnknownRecord, strict = false): Array<Fleet | undefined> {
  const fleets = range(4).map((index) => {
    const fleet = value[`f${index}`]
    return isRecord(fleet) && Object.keys(fleet).length
      ? newFleet(fleet, strict)
      : undefined
  })
  return trimTrailingEmptyFleets(fleets)
}

function codeConversion(
  value: unknown,
  strict = false,
): Array<Fleet | undefined> | undefined {
  if (Array.isArray(value)) return oldVer(value)
  if (isRecord(value)) {
    // Version 3 is intentionally unsupported; DeckBuilder v4 and poi-h-v1 are supported.
    if (value.version === 4) return newVer(value, strict)
    if (value.version === 'poi-h-v1' && isValidFleetCollection(value.fleets)) {
      return trimTrailingEmptyFleets(value.fleets)
    }
  }
  return undefined
}

function getTyku(
  data: FleetShip[],
  equips: EquipIndex,
  ships: ShipIndex,
  landbaseStatus = 0,
): TykuResult {
  let minTyku = 0
  let maxTyku = 0
  let basicTyku = 0
  for (const ship of data) {
    if (!ship.id) continue
    const maxeq = ships[String(ship.id)]?.api_maxeq ?? []
    ship.slots.forEach((slot, index) => {
      if (!slot) return
      const equip = equips[String(slot.id)]
      if (!equip || !Array.isArray(equip.api_type)) return
      const slotSize = Math.max(0, safeNum(maxeq[index]))
      const level = clampAlv(safeNum(slot.alv))
      const slotLv = safeNum(slot.lv)
      const aa = safeNum(equip.api_tyku)
      const factor = safeNum(equip.api_baku) > 0 ? 0.25 : 0.2
      const type = equip.api_type[2]
      const levelBonus = AIRCRAFT_LEVEL_BONUS[type]?.[level] ?? 0
      let temp = 0
      if ([6, 7, 8, 45, 47, 56, 57, 58].includes(type)) {
        temp += Math.sqrt(slotSize) * (aa + slotLv * factor) + levelBonus
        basicTyku += Math.floor(Math.sqrt(slotSize) * aa)
        minTyku += Math.floor(temp + Math.sqrt(AIRCRAFT_EXP_TABLE[level] / 10))
        maxTyku += Math.floor(
          temp + Math.sqrt((AIRCRAFT_EXP_TABLE[level + 1] - 1) / 10),
        )
      } else if (type === 11) {
        temp += Math.sqrt(slotSize) * aa + levelBonus
        basicTyku += Math.floor(Math.sqrt(slotSize) * aa)
        minTyku += Math.floor(temp + Math.sqrt(AIRCRAFT_EXP_TABLE[level] / 10))
        maxTyku += Math.floor(
          temp + Math.sqrt((AIRCRAFT_EXP_TABLE[level + 1] - 1) / 10),
        )
      } else if (type === 48) {
        let bonus = 0
        if (landbaseStatus === 1) bonus = 1.5 * safeNum(equip.api_houk)
        if (landbaseStatus === 2) {
          bonus = safeNum(equip.api_houk) + 2 * safeNum(equip.api_houm)
        }
        temp +=
          Math.sqrt(slotSize) * (aa + bonus + slotLv * factor) + levelBonus
        basicTyku += Math.floor(Math.sqrt(slotSize) * aa)
        minTyku += Math.floor(temp + Math.sqrt(AIRCRAFT_EXP_TABLE[level] / 10))
        maxTyku += Math.floor(
          temp + Math.sqrt((AIRCRAFT_EXP_TABLE[level + 1] - 1) / 10),
        )
      } else if ([10, 41].includes(type) && landbaseStatus === 1) {
        temp += Math.sqrt(slotSize) * aa
        minTyku += Math.floor(temp + Math.sqrt(AIRCRAFT_EXP_TABLE[level] / 10))
        maxTyku += Math.floor(
          temp + Math.sqrt((AIRCRAFT_EXP_TABLE[level + 1] - 1) / 10),
        )
      }
    })
  }
  return { basic: basicTyku, min: minTyku, max: maxTyku }
}

function getShipAllSlots(ship: FleetShip): Slot[] {
  const slots: Slot[] = []
  if (Array.isArray(ship.slots)) {
    for (const slot of ship.slots) {
      if (slot && isValidSlot(slot)) slots.push(slot)
    }
  }
  const ex = getShipExtraSlot(ship)
  if (ex) slots.push(ex)
  return slots
}

function getSaku25(data: FleetShip[], equips: EquipIndex): Saku25Result {
  let recon = 0
  let shipSaku = 0
  let radar = 0
  for (const ship of data) {
    if (!ship.id) continue
    shipSaku += safeNum(ship.saku)
    for (const slot of getShipAllSlots(ship)) {
      const equip = equips[String(slot.id)]
      if (!equip || !Array.isArray(equip.api_type)) continue
      const equipSaku = safeNum(equip.api_saku)
      switch (equip.api_type[3]) {
        case 9:
          recon += equipSaku
          shipSaku -= equipSaku
          break
        case 10:
          if (equip.api_type[2] === 10) {
            recon += equipSaku
            shipSaku -= equipSaku
          }
          break
        case 11:
          radar += equipSaku
          shipSaku -= equipSaku
          break
        default:
          break
      }
    }
  }
  recon *= 2
  shipSaku = Math.sqrt(Math.max(0, shipSaku)) || 0
  return {
    recon: round2(recon),
    radar: round2(radar),
    ship: round2(shipSaku),
    total: round2(recon + radar + shipSaku),
  }
}

function getSaku25a(
  data: FleetShip[],
  equips: EquipIndex,
  teitokuLv: number,
): SakuFormulaResult {
  let shipSaku = 0
  let item = 0
  for (const ship of data) {
    if (!ship.id) continue
    let pure = safeNum(ship.saku)
    for (const slot of getShipAllSlots(ship)) {
      const equip = equips[String(slot.id)]
      if (!equip || !Array.isArray(equip.api_type)) continue
      const equipSaku = safeNum(equip.api_saku)
      pure -= equipSaku
      switch (equip.api_type[3]) {
        case 7:
          item += equipSaku * 1.04
          break
        case 8:
          item += equipSaku * 1.37
          break
        case 9:
          item += equipSaku * 1.66
          break
        case 10:
          if (equip.api_type[2] === 10) item += equipSaku * 2
          else if (equip.api_type[2] === 11) item += equipSaku * 1.78
          break
        case 11:
          if (equip.api_type[2] === 12) item += equipSaku
          else if (equip.api_type[2] === 13) item += equipSaku * 0.99
          break
        case 24:
          item += equipSaku * 0.91
          break
        default:
          break
      }
    }
    shipSaku += Math.sqrt(Math.max(0, pure)) * 1.69
  }
  const teitoku = 0.61 * Math.floor((safeNum(teitokuLv) + 4) / 5) * 5
  return {
    ship: round2(shipSaku),
    item: round2(item),
    teitoku: round2(teitoku),
    total: round2(shipSaku + item - teitoku),
  }
}

function getSaku33(
  data: FleetShip[],
  equips: EquipIndex,
  teitokuLv: number,
  modifier = 1,
): SakuFormulaResult {
  let shipSaku = 0
  let item = 0
  let shipCount = 6
  for (const ship of data) {
    shipCount -= 1
    let pure = safeNum(ship.saku)
    for (const slot of getShipAllSlots(ship)) {
      const equip = equips[String(slot.id)]
      if (!equip || !Array.isArray(equip.api_type)) continue
      const equipSaku = safeNum(equip.api_saku)
      const slotLv = Math.max(0, safeNum(slot.lv))
      pure -= equipSaku
      switch (equip.api_type[2]) {
        case 8:
          item += equipSaku * 0.8
          break
        case 9:
          item += equipSaku
          break
        case 10:
          item += (equipSaku + 1.2 * Math.sqrt(slotLv)) * 1.2
          break
        case 11:
          item += equipSaku * 1.1
          break
        case 12:
        case 13:
          item += (equipSaku + 1.25 * Math.sqrt(slotLv)) * 0.6
          break
        default:
          item += equipSaku * 0.6
          break
      }
    }
    shipSaku += Math.sqrt(Math.max(0, pure))
  }
  item *= modifier
  const teitoku = Math.ceil(safeNum(teitokuLv) * 0.4)
  return {
    ship: round2(shipSaku),
    item: round2(item),
    teitoku: round2(teitoku),
    total: round2(shipSaku + item - teitoku + 2 * shipCount),
  }
}

function getSoku(fleet: FleetShip[]): string | undefined {
  let minSpeed = Number.POSITIVE_INFINITY
  for (const ship of fleet) {
    if (isFiniteNumber(ship.soku) && ship.soku > 0 && ship.soku < minSpeed) {
      minSpeed = ship.soku
    }
  }
  if (!Number.isFinite(minSpeed)) return undefined
  return SPEED_INTERPRETATION[minSpeed]
}

export function getDetails(
  fleet: FleetShip[],
  equips: EquipIndex,
  ships: ShipIndex,
  teitokuLv: number,
): DetailsResult {
  const totalLv = fleet.reduce(
    (sum, ship) => sum + (isFiniteNumber(ship.lv) && ship.lv > 0 ? ship.lv : 0),
    0,
  )
  return {
    tyku: getTyku(fleet, equips, ships),
    saku25: getSaku25(fleet, equips),
    saku25a: getSaku25a(fleet, equips, teitokuLv),
    saku33: getSaku33(fleet, equips, teitokuLv),
    saku33x3: getSaku33(fleet, equips, teitokuLv, 3),
    saku33x4: getSaku33(fleet, equips, teitokuLv, 4),
    soku: getSoku(fleet),
    totalLv,
  }
}

export function getLosDisplay(details: LosInputs): LosDisplay | undefined {
  if (isAvailable(details.saku33.total) && details.saku33.total !== 0) {
    return { value: details.saku33.total, source: 'formula33' }
  }
  if (isAvailable(details.saku25.total)) {
    return { value: details.saku25.total, source: 'legacy' }
  }
  if (isAvailable(details.saku25a.total)) {
    return { value: details.saku25a.total, source: 'fall' }
  }
  return undefined
}

function isPassthroughSavedData(
  value: UnknownRecord,
): value is PassthroughSavedFleetData {
  return value.version === 'poi-h-v1' && Boolean(value.fleets)
}

export function isSavedFleetData(
  value: SavedDataRecord | Record<string, never> | undefined,
): value is SavedFleetData {
  return (
    isRecord(value) &&
    value.version === 'poi-h-v1' &&
    isValidFleetCollection(value.fleets) &&
    (value.note === undefined || typeof value.note === 'string')
  )
}

function convertSavedEntry(
  title: string,
  raw: unknown,
  strict = false,
): SavedDataRecord | undefined {
  const record = requireRecord(raw, `saved record ${title}`)
  const { version, ships, tags } = record
  if (version !== 'poi-h-v1') {
    const fleets = codeConversion(ships, strict)
    if (!fleets) return undefined
    return {
      fleets,
      note: Array.isArray(tags) ? tags.join(' ') : '',
      version: 'poi-h-v1',
    }
  }
  // Preserve historical poi-h-v1 records that carry a truthy fleets field.
  if (!isPassthroughSavedData(record)) return undefined
  return record
}

/**
 * Lenient conversion used when importing external files: skips invalid records
 * so valid entries in the same file can still be imported.
 */
export function transSavedData(oldData: unknown): SavedDataRecords {
  const result = createRecordMap()
  if (!isRecord(oldData)) return result
  for (const title of Object.keys(oldData)) {
    try {
      const converted = convertSavedEntry(title, oldData[title], false)
      if (converted && converted.fleets) {
        setRecordEntry(result, title, converted)
      }
    } catch {
      continue
    }
  }
  return result
}

/**
 * Strict conversion used when loading the user's own account file: throws on
 * any unparseable or unsupported entry so a subsequent save never silently
 * strips and permanently destroys existing data.
 */
export function loadAccountRecords(raw: unknown): SavedDataRecords {
  if (!isRecord(raw)) {
    throw new TypeError('Saved composition data must be a JSON object')
  }
  const result = createRecordMap()
  for (const title of Object.keys(raw)) {
    const converted = convertSavedEntry(title, raw[title], true)
    if (!converted) {
      throw new TypeError(`Saved composition "${title}" is malformed or unsupported`)
    }
    setRecordEntry(result, title, converted)
  }
  return result
}

export function getHenseiDataByCode(code: unknown): Array<Fleet | undefined> {
  const converted = codeConversion(code)
  return converted ? trimTrailingEmptyFleets(converted) : []
}

export function parseCodeInput(text: string): CodeParseResult {
  const trimmed = text.trim()
  if (!trimmed) return { ok: false, error: 'invalidJson' }
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    return { ok: false, error: 'invalidJson' }
  }
  try {
    const converted = codeConversion(parsed)
    if (!converted) return { ok: false, error: 'unsupportedFormat' }
    const fleets = trimTrailingEmptyFleets(converted)
    if (!hasValidShip(fleets)) return { ok: false, error: 'unsupportedFormat' }
    return { ok: true, fleets }
  } catch {
    return { ok: false, error: 'unsupportedFormat' }
  }
}

export function getHenseiDataByApi(
  fleets: unknown,
  ships: unknown,
  equips: unknown,
): Array<Fleet | undefined> {
  const fleetList = requireArray(fleets, 'API fleets')
  const shipIndex = requireRecord(ships, 'API ships')
  const equipIndex = requireRecord(equips, 'API equips')
  const converted = fleetList.map((rawFleet): Fleet | undefined => {
    const shipRefs = requireArray(rawFleet, 'API fleet')
    const mappedShips: Array<FleetShip | undefined> = shipRefs.map((rawRef) => {
      const ref = requireRecord(rawRef, 'API ship reference')
      if (ref.id === -1 || ref.id === undefined || ref.id === null) {
        return undefined
      }
      const ship = shipIndex[String(ref.id)]
      if (!isRecord(ship)) return undefined
      const apiSlots = requireArray(ship.api_slot, 'API slots').map((id) =>
        requireNumber(id, 'API slot id'),
      )
      const apiSaku = requireArray(
        ship.api_sakuteki,
        'API reconnaissance',
      ).map((value) => requireNumber(value, 'API reconnaissance'))
      // Preserve exact equipment slot indices so carrier capacities align with slots.
      const rawSlots: Array<Slot | null> = apiSlots.map((slotId) => {
        if (slotId <= 0) return null
        const equip = equipIndex[String(slotId)]
        if (!isRecord(equip) || !isIdentifier(equip.api_slotitem_id)) {
          return null
        }
        const slot: Slot = {
          id: equip.api_slotitem_id,
          lv: isFiniteNumber(equip.api_level) ? equip.api_level : 0,
        }
        if (isFiniteNumber(equip.api_alv) && equip.api_alv > 0) {
          slot.alv = equip.api_alv
        }
        return slot
      })
      const slots: SlotList = trimTrailingEmpty(rawSlots)
      const result: FleetShip = {
        id: requireIdentifier(ship.api_ship_id, 'API ship id'),
        lv: isFiniteNumber(ship.api_lv) ? ship.api_lv : null,
        saku: apiSaku[0] ?? 0,
        slots,
        soku: isFiniteNumber(ship.api_soku) ? ship.api_soku : 0,
      }
      const extra = isFiniteNumber(ship.api_slot_ex) ? ship.api_slot_ex : 0
      if (extra > 0) {
        // api_slot_ex is an owned instance ID, never a master equipment ID.
        // Only attach `ex` when it resolves to a real owned equip record.
        const extraEquip = equipIndex[String(extra)]
        if (isRecord(extraEquip) && isIdentifier(extraEquip.api_slotitem_id)) {
          const exSlot: ExtraSlot = {
            id: extraEquip.api_slotitem_id,
            lv: isFiniteNumber(extraEquip.api_level)
              ? extraEquip.api_level
              : 0,
          }
          if (isFiniteNumber(extraEquip.api_alv) && extraEquip.api_alv > 0) {
            exSlot.alv = extraEquip.api_alv
          }
          result.ex = exSlot
        }
      }
      return result
    })
    const trimmed = trimTrailingEmpty(mappedShips)
    return trimmed.some(Boolean) ? trimmed : undefined
  })
  return trimTrailingEmptyFleets(converted)
}

export function dataToThirdparty(
  oldData: Array<Fleet | null | undefined>,
): UnknownRecord {
  const result: UnknownRecord = { version: 4 }
  oldData.forEach((fleet, fleetIndex) => {
    const outputFleet: UnknownRecord = {}
    if (fleet) {
      fleet.forEach((ship, shipIndex) => {
        if (!ship || !ship.id) return
        const items: UnknownRecord = {}
        const outputShip: UnknownRecord = {
          id: ship.id,
          lv: safeNum(ship.lv),
          luck: -1,
          items,
        }
        ship.slots.forEach((slot, slotIndex) => {
          if (!slot) return
          const outputSlot: UnknownRecord = {
            id: slot.id,
            rf: safeNum(slot.lv),
          }
          if (slot.alv) outputSlot.mas = slot.alv
          items[`i${slotIndex + 1}`] = outputSlot
        })
        const ex = getShipExtraSlot(ship)
        if (ex) {
          const outputEx: UnknownRecord = {
            id: ex.id,
            rf: safeNum(ex.lv),
          }
          if (ex.alv) outputEx.mas = ex.alv
          items.ix = outputEx
        }
        outputFleet[`s${shipIndex + 1}`] = outputShip
      })
    }
    result[`f${fleetIndex + 1}`] = outputFleet
  })
  return result
}
