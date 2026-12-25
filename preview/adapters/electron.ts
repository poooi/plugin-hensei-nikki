export const ipcRenderer = {
  invoke: async (channel: string, value: unknown) => {
    if (channel === 'clipboard::write-text' && typeof value === 'string') {
      ;(window as any).__lastCopied = value
      return true
    }
    return false
  },
}

export const clipboard = {
  writeText: (text: string) => {
    ;(window as any).__lastCopied = text
  },
}

export const shell = {
  openExternal: (url: string) => {
    ;(window as any).__lastExternalUrl = url
  },
}

export const remote = {
  dialog: {
    showOpenDialog: async () => ({ canceled: true, filePaths: [] }),
    showSaveDialog: async () => ({ canceled: true }),
  },
  clipboard: {
    writeText: async (text: string) => {
      ;(window as any).__lastCopied = text
    },
    readText: async () =>
      typeof (window as any).__lastCopied === 'string'
        ? (window as any).__lastCopied
        : '',
  },
}
