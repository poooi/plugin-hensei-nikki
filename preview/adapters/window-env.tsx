import { createContext } from 'react'

export const WindowEnv = createContext<{ window: Window }>({
  window: globalThis.window,
})
