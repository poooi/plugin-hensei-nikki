import { readFile, writeFile } from 'node:fs/promises'
import * as electron from 'electron'

import type { SavedDataRecords } from './calc'

function resolveRemote(): typeof electron.remote | undefined {
  if (electron.remote) return electron.remote
  if (typeof window !== 'undefined' && window.remote) {
    return window.remote as typeof electron.remote
  }
  return undefined
}

function resolveDialog(): electron.DialogLike | undefined {
  const remote = resolveRemote()
  if (remote?.dialog) return remote.dialog
  if (typeof remote?.require === 'function') {
    try {
      const mod = remote.require('electron')
      if (mod?.dialog) return mod.dialog as electron.DialogLike
    } catch {
      return undefined
    }
  }
  return undefined
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof electron.ipcRenderer?.invoke === 'function') {
    try {
      const result = await electron.ipcRenderer.invoke(
        'clipboard::write-text',
        text,
      )
      if (result !== false) return true
    } catch {
      // Fall through to alternative clipboard mechanisms.
    }
  }

  const remote = resolveRemote()
  if (typeof remote?.clipboard?.writeText === 'function') {
    try {
      await remote.clipboard.writeText(text)
      return true
    } catch {
      // Fall through.
    }
  }

  if (typeof electron.clipboard?.writeText === 'function') {
    try {
      electron.clipboard.writeText(text)
      return true
    } catch {
      // Fall through.
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }

  return false
}

export async function readFromClipboard(): Promise<string | null> {
  const remote = resolveRemote()
  if (typeof remote?.clipboard?.readText === 'function') {
    try {
      const result = await remote.clipboard.readText()
      if (typeof result === 'string') return result
    } catch {
      // Fall through.
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.readText === 'function'
  ) {
    try {
      const result = await navigator.clipboard.readText()
      if (typeof result === 'string') return result
    } catch {
      return null
    }
  }

  return null
}

export async function openJsonFileDialog(
  title: string,
): Promise<string | undefined> {
  const dialog = resolveDialog()
  if (!dialog) return undefined
  const options = {
    title,
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  }

  if (typeof dialog.showOpenDialog === 'function') {
    const result = await dialog.showOpenDialog(options)
    if (Array.isArray(result)) return result[0]
    if (result && !result.canceled && Array.isArray(result.filePaths)) {
      return result.filePaths[0]
    }
    return undefined
  }

  if (typeof dialog.showOpenDialogSync === 'function') {
    const result = dialog.showOpenDialogSync(options)
    return result?.[0]
  }

  return undefined
}

export async function saveJsonFileDialog(
  title: string,
  defaultPath = 'HenseiNikki.json',
): Promise<string | undefined> {
  const dialog = resolveDialog()
  if (!dialog) return undefined
  const options = {
    title,
    defaultPath,
    filters: [{ name: 'JSON', extensions: ['json'] }],
  }

  if (typeof dialog.showSaveDialog === 'function') {
    const result = await dialog.showSaveDialog(options)
    if (typeof result === 'string') return result
    if (result && !result.canceled && typeof result.filePath === 'string') {
      return result.filePath
    }
    return undefined
  }

  if (typeof dialog.showSaveDialogSync === 'function') {
    return dialog.showSaveDialogSync(options)
  }

  return undefined
}

export async function readImportJsonFile(filePath: string): Promise<unknown> {
  const contents = await readFile(filePath, 'utf8')
  const parsed: unknown = JSON.parse(contents)
  return parsed
}

export async function writeExportJsonFile(
  filePath: string,
  data: SavedDataRecords,
): Promise<void> {
  await writeFile(filePath, JSON.stringify(data, null, 2), 'utf8')
}

export function openExternalUrl(url: string): void {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return
    void electron.shell?.openExternal(parsed.toString())
  } catch {
    // Ignore malformed URLs.
  }
}

export function notifyToast(
  message: string,
  type: 'info' | 'success' | 'warning' | 'error' = 'info',
): void {
  if (typeof window !== 'undefined' && typeof window.toast === 'function') {
    window.toast(message, { type })
  }
}
