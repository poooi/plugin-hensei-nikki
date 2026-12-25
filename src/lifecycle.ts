import { store } from 'views/create-store'
import i18next from 'views/env-parts/i18next'

import FileWriter from './file-writer'
import { notifyToast } from './host'
import {
  createAccountSupervisor,
  type PersistenceWriter,
} from './persistence'
import { PLUGIN_KEY } from './redux'

const translate = i18next.getFixedT(null, [PLUGIN_KEY, 'resources'])

// Keep one serialized writer per host window so module reloads cannot let an
// older queued write overwrite a newer edit.
const WRITER_SYMBOL = Symbol.for('poi-plugin-hensei-nikki@file-writer')

const getHostWriter = (): PersistenceWriter => {
  const host = window as Window & { [WRITER_SYMBOL]?: PersistenceWriter }
  const existing = host[WRITER_SYMBOL]
  if (existing) return existing
  const writer = new FileWriter()
  host[WRITER_SYMBOL] = writer
  return writer
}

const supervisor = createAccountSupervisor({
  store,
  writer: getHostWriter(),
  onError: () => {
    notifyToast(translate('Failed to load saved compositions'), 'error')
  },
  onWriteError: () => {
    notifyToast(translate('Failed to save compositions'), 'error')
  },
})

export const pluginDidLoad = (): void => {
  supervisor.start()
}

export const pluginWillUnload = async (): Promise<void> => {
  supervisor.stop()
  await getHostWriter().drain?.()
}
