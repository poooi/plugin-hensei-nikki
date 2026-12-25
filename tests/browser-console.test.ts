import { describe, expect, it } from 'vitest'

import { validateConsole } from './browser-console'

describe('browser console contract', () => {
  it('passes when no warnings or errors occur', () => {
    expect(() => validateConsole([])).not.toThrow()
  })

  it('rejects unexpected console warnings', () => {
    expect(() =>
      validateConsole([
        { argCount: 1, detail: 'boom', message: 'boom', method: 'warn' },
      ]),
    ).toThrow(/unexpected console output/)
  })

  it('matches explicitly declared console calls', () => {
    expect(() =>
      validateConsole(
        [{ argCount: 1, detail: 'known', message: 'known', method: 'error' }],
        [{ method: 'error', message: 'known', count: 1, args: 1 }],
      ),
    ).not.toThrow()
  })
})
