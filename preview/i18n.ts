import i18next, { type i18n as I18nInstance } from 'i18next'

import enUS from '../i18n/en-US.json'
import jaJP from '../i18n/ja-JP.json'
import koKR from '../i18n/ko-KR.json'
import zhCN from '../i18n/zh-CN.json'
import zhTW from '../i18n/zh-TW.json'

export const LANGUAGES = ['en-US', 'ja-JP', 'ko-KR', 'zh-CN', 'zh-TW'] as const

export type Language = (typeof LANGUAGES)[number]

export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value)

const resourceEnUS: Record<string, string> = {
  長門改二: 'Nagato Kai Ni',
  陸奥改二: 'Mutsu Kai Ni',
  翔鶴改二甲: 'Shoukaku Kai Ni Kou',
  赤城改二: 'Akagi Kai Ni',
  矢矧改二乙: 'Yahagi Kai Ni Otsu',
  綾波改二: 'Ayanami Kai Ni',
  吹雪改二: 'Fubuki Kai Ni',
  時雨改二: 'Shigure Kai Ni',
  駆逐艦: 'DD',
  軽巡洋艦: 'CL',
  航空巡洋艦: 'CAV',
  戦艦: 'BB',
  正規空母: 'CV',
  装甲空母: 'CVB',
  試製51cm連装砲: 'Prototype 51cm Twin Gun Mount',
  熟練見張員: 'Skilled Lookouts',
  一式徹甲弾: 'Type 1 Armor Piercing Shell',
  '九八式水上偵察機(夜偵)': 'Type 98 Recon Seaplane (Night Scout)',
  烈風改: 'Reppuu Kai',
  '零式艦戦52型(熟練)': 'Type 0 Fighter Model 52 (Skilled)',
  '天山一二型(村田隊)': 'Tenzan Model 12 (Murata Squadron)',
  彩雲: 'Saiun',
  '10cm連装高角砲+高射装置': '10cm Twin High-angle Gun Mount + AAFD',
  '61cm五連装(酸素)魚雷': '61cm Quintuple (Oxygen) Torpedo Mount',
  応急修理要員: 'Emergency Repair Personnel',
  強化型艦本式缶: 'Enhanced Kanhon Type Boiler',
  '22号対水上電探': 'Type 22 Surface Radar',
}

const resourceZhCN: Record<string, string> = {
  長門改二: '长门改二',
  陸奥改二: '陆奥改二',
  翔鶴改二甲: '翔鹤改二甲',
  赤城改二: '赤城改二',
  矢矧改二乙: '矢矧改二乙',
  綾波改二: '绫波改二',
  吹雪改二: '吹雪改二',
  時雨改二: '时雨改二',
  駆逐艦: '驱逐',
  軽巡洋艦: '轻巡',
  航空巡洋艦: '航巡',
  戦艦: '战舰',
  正規空母: '航母',
  装甲空母: '装母',
  試製51cm連装砲: '试制51cm连装炮',
  熟練見張員: '熟练见张员',
  一式徹甲弾: '一式彻甲弹',
  '九八式水上偵察機(夜偵)': '九八式水上侦察机(夜侦)',
  烈風改: '烈风改',
  '零式艦戦52型(熟練)': '零式舰战52型(熟练)',
  '天山一二型(村田隊)': '天山一二型(村田队)',
  彩雲: '彩云',
  '10cm連装高角砲+高射装置': '10cm连装高角炮+高射装置',
  '61cm五連装(酸素)魚雷': '61cm五连装(酸素)鱼雷',
  応急修理要員: '应急修理要员',
  強化型艦本式缶: '强化型舰本式缶',
  '22号対水上電探': '22号对水上电探',
}

const resourceJaJP: Record<string, string> = Object.fromEntries(
  Object.keys(resourceEnUS).map((k) => [k, k]),
)

const resources = {
  'en-US': { 'poi-plugin-hensei-nikki': enUS, resources: resourceEnUS },
  'ja-JP': { 'poi-plugin-hensei-nikki': jaJP, resources: resourceJaJP },
  'ko-KR': { 'poi-plugin-hensei-nikki': koKR, resources: resourceJaJP },
  'zh-CN': { 'poi-plugin-hensei-nikki': zhCN, resources: resourceZhCN },
  'zh-TW': { 'poi-plugin-hensei-nikki': zhTW, resources: resourceZhCN },
}

export const i18n: I18nInstance = i18next.createInstance()

i18n.init({
  defaultNS: 'poi-plugin-hensei-nikki',
  fallbackLng: 'en-US',
  initAsync: false,
  interpolation: { escapeValue: false },
  lng: 'en-US',
  ns: ['poi-plugin-hensei-nikki', 'resources'],
  resources,
})

export const setLanguage = (language: Language) => {
  if (i18n.language !== language) {
    void i18n.changeLanguage(language)
  }
}

export const escapeI18nKey = (key: string): string =>
  key.replace(/\.\W/g, '').replace(/\.$/, '').replace(/:\s/g, '').replace(/:$/, '')

export default i18n
