import type { SavedDataRecords } from '../src/calc'

export interface PreviewMasterData {
  $ships: Record<
    string,
    { api_name: string; api_stype: number; api_maxeq: number[] }
  >
  $shipTypes: Record<string, { api_name: string }>
  $equips: Record<
    string,
    {
      api_name: string
      api_type: number[]
      api_baku: number
      api_houk: number
      api_houm: number
      api_saku: number
      api_tyku: number
    }
  >
}

export const masterData: PreviewMasterData = {
  $shipTypes: {
    '2': { api_name: '駆逐艦' },
    '3': { api_name: '軽巡洋艦' },
    '6': { api_name: '航空巡洋艦' },
    '9': { api_name: '戦艦' },
    '11': { api_name: '正規空母' },
    '18': { api_name: '装甲空母' },
  },
  $ships: {
    '541': { api_name: '長門改二', api_stype: 9, api_maxeq: [3, 3, 6, 3] },
    '573': { api_name: '陸奥改二', api_stype: 9, api_maxeq: [3, 3, 6, 3] },
    '461': { api_name: '翔鶴改二甲', api_stype: 18, api_maxeq: [27, 27, 27, 12] },
    '594': { api_name: '赤城改二', api_stype: 11, api_maxeq: [21, 21, 32, 12] },
    '498': { api_name: '矢矧改二乙', api_stype: 3, api_maxeq: [3, 3, 6, 3] },
    '468': { api_name: '綾波改二', api_stype: 2, api_maxeq: [0, 0, 0, 0] },
    '426': { api_name: '吹雪改二', api_stype: 2, api_maxeq: [0, 0, 0, 0] },
    '446': { api_name: '時雨改二', api_stype: 2, api_maxeq: [0, 0, 0, 0] },
  },
  $equips: {
    '128': {
      api_name: '試製51cm連装砲',
      api_type: [1, 1, 3, 3, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 1,
      api_saku: 0,
      api_tyku: 0,
    },
    '129': {
      api_name: '熟練見張員',
      api_type: [12, 23, 39, 32, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 2,
      api_saku: 1,
      api_tyku: 0,
    },
    '116': {
      api_name: '一式徹甲弾',
      api_type: [12, 13, 19, 13, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 2,
      api_saku: 0,
      api_tyku: 0,
    },
    '102': {
      api_name: '九八式水上偵察機(夜偵)',
      api_type: [5, 7, 10, 10, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 1,
      api_saku: 3,
      api_tyku: 0,
    },
    '138': {
      api_name: '烈風改',
      api_type: [3, 5, 6, 6, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 2,
      api_saku: 0,
      api_tyku: 12,
    },
    '152': {
      api_name: '零式艦戦52型(熟練)',
      api_type: [3, 5, 6, 6, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 1,
      api_saku: 0,
      api_tyku: 9,
    },
    '144': {
      api_name: '天山一二型(村田隊)',
      api_type: [3, 5, 8, 8, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 2,
      api_saku: 4,
      api_tyku: 1,
    },
    '54': {
      api_name: '彩雲',
      api_type: [3, 5, 9, 9, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 2,
      api_saku: 9,
      api_tyku: 0,
    },
    '122': {
      api_name: '10cm連装高角砲+高射装置',
      api_type: [1, 1, 1, 16, 0],
      api_baku: 0,
      api_houk: 1,
      api_houm: 1,
      api_saku: 0,
      api_tyku: 10,
    },
    '58': {
      api_name: '61cm五連装(酸素)魚雷',
      api_type: [2, 3, 5, 5, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 1,
      api_saku: 0,
      api_tyku: 0,
    },
    '43': {
      api_name: '応急修理要員',
      api_type: [9, 14, 23, 14, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 0,
      api_saku: 0,
      api_tyku: 0,
    },
    '73': {
      api_name: '強化型艦本式缶',
      api_type: [8, 10, 17, 19, 0],
      api_baku: 0,
      api_houk: 10,
      api_houm: 0,
      api_saku: 0,
      api_tyku: 0,
    },
    '13': {
      api_name: '22号対水上電探',
      api_type: [5, 8, 12, 11, 0],
      api_baku: 0,
      api_houk: 0,
      api_houm: 3,
      api_saku: 5,
      api_tyku: 0,
    },
  },
}

export const sampleRecords: SavedDataRecords = {
  '5-5 Monthly Fleet': {
    version: 'poi-h-v1',
    note: 'Nagato-Mutsu touch setup for 5-5 boss route. Keep AP shells max improved.',
    fleets: [
      [
        {
          id: 541,
          lv: 125,
          saku: 72,
          soku: 5,
          slots: [
            { id: 128, lv: 6 },
            { id: 128, lv: 4 },
            { id: 102, lv: 10, alv: 7 },
            { id: 116, lv: 10 },
          ],
          ex: { id: 129, lv: 0 },
        },
        {
          id: 573,
          lv: 119,
          saku: 70,
          soku: 5,
          slots: [
            { id: 128, lv: 2 },
            { id: 128, lv: 0 },
            { id: 13, lv: 8 },
            { id: 116, lv: 9 },
          ],
          ex: { id: 43, lv: 0 },
        },
        {
          id: 461,
          lv: 132,
          saku: 94,
          soku: 10,
          slots: [
            { id: 144, lv: 0, alv: 7 },
            { id: 138, lv: 0, alv: 7 },
            { id: 152, lv: 10, alv: 7 },
            { id: 54, lv: 0, alv: 5 },
          ],
          ex: { id: 73, lv: 0 },
        },
        {
          id: 498,
          lv: 110,
          saku: 68,
          soku: 10,
          slots: [
            { id: 122, lv: 10 },
            { id: 13, lv: 4 },
            { id: 58, lv: 9 },
          ],
          ex: { id: 129, lv: 0 },
        },
        {
          id: 468,
          lv: 99,
          saku: 52,
          soku: 10,
          slots: [
            { id: 58, lv: 10 },
            { id: 58, lv: 7 },
            { id: 129, lv: 0 },
          ],
        },
        {
          id: 446,
          lv: 97,
          saku: 54,
          soku: 10,
          slots: [
            { id: 58, lv: 6 },
            { id: 122, lv: 6 },
            { id: 13, lv: 0 },
          ],
        },
      ],
      [
        {
          id: 594,
          lv: 118,
          saku: 88,
          soku: 10,
          slots: [
            { id: 144, lv: 0, alv: 6 },
            { id: 138, lv: 0, alv: 7 },
            { id: 152, lv: 4, alv: 3 },
            { id: 54, lv: 0, alv: 1 },
          ],
        },
        {
          id: 426,
          lv: 92,
          saku: 48,
          soku: 10,
          slots: [
            { id: 122, lv: 9 },
            { id: 122, lv: 4 },
            { id: 13, lv: 2 },
          ],
        },
      ],
    ],
  },
  'E-4 Escort': {
    version: 'poi-h-v1',
    note: 'Fast destroyer-led night cut-in escort.',
    fleets: [
      [
        {
          id: 498,
          lv: 110,
          saku: 68,
          soku: 10,
          slots: [
            { id: 122, lv: 10 },
            { id: 58, lv: 10 },
            { id: 102, lv: 0, alv: 7 },
          ],
        },
        {
          id: 468,
          lv: 99,
          saku: 52,
          soku: 10,
          slots: [
            { id: 58, lv: 10 },
            { id: 58, lv: 8 },
            { id: 129, lv: 0 },
          ],
        },
      ],
    ],
  },
  '3-5 North': {
    version: 'poi-h-v1',
    note: 'Heavy carrier fighter sweep.',
    fleets: [
      [
        {
          id: 594,
          lv: 120,
          saku: 88,
          soku: 10,
          slots: [
            { id: 138, lv: 0, alv: 7 },
            { id: 152, lv: 10, alv: 7 },
            { id: 144, lv: 0, alv: 7 },
            { id: 54, lv: 0, alv: 7 },
          ],
        },
      ],
    ],
  },
}

export function createHenseiState(records: SavedDataRecords = sampleRecords) {
  return {
    const: masterData,
    info: {
      basic: {
        api_level: 120,
        api_member_id: '123456',
      },
      fleets: [
        { api_id: 1, api_name: 'First Fleet', api_ship: [1, 2, -1, -1, -1, -1] },
        { api_id: 2, api_name: 'Second Fleet', api_ship: [3, -1, -1, -1, -1, -1] },
        { api_id: 3, api_name: 'Third Fleet', api_ship: [-1, -1, -1, -1, -1, -1] },
        { api_id: 4, api_name: 'Fourth Fleet', api_ship: [-1, -1, -1, -1, -1, -1] },
      ],
      ships: {
        '1': {
          api_ship_id: 541,
          api_lv: 125,
          api_sakuteki: [72],
          api_soku: 5,
          api_slot: [101, 102, 103, -1, -1],
          api_slot_ex: 104,
        },
        '2': {
          api_ship_id: 468,
          api_lv: 99,
          api_sakuteki: [52],
          api_soku: 10,
          api_slot: [105, -1, -1, -1, -1],
          api_slot_ex: 0,
        },
        '3': {
          api_ship_id: 461,
          api_lv: 132,
          api_sakuteki: [94],
          api_soku: 10,
          api_slot: [106, -1, -1, -1, -1],
          api_slot_ex: 0,
        },
      },
      equips: {
        '101': { api_slotitem_id: 128, api_level: 6, api_alv: 0 },
        '102': { api_slotitem_id: 102, api_level: 10, api_alv: 7 },
        '103': { api_slotitem_id: 116, api_level: 10, api_alv: 0 },
        '104': { api_slotitem_id: 129, api_level: 0, api_alv: 0 },
        '105': { api_slotitem_id: 58, api_level: 10, api_alv: 0 },
        '106': { api_slotitem_id: 138, api_level: 0, api_alv: 7 },
      },
    },
    ext: {
      'poi-plugin-hensei-nikki': {
        _: {
          account: '123456',
          ready: true,
          loading: false,
          error: null as string | null,
          data: records,
        },
      },
    },
  }
}
