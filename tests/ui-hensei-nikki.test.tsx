// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('electron', async () => import('../preview/adapters/electron'))
vi.mock('views/components/etc/icon', async () => import('../preview/adapters/icon'))
vi.mock('views/components/etc/overlay', async () => import('../preview/adapters/overlay'))
vi.mock('views/components/etc/window-env', async () => import('../preview/adapters/window-env'))
vi.mock('views/create-store', async () => import('../preview/adapters/create-store'))
vi.mock('views/env-parts/i18next', async () => import('../preview/i18n'))
vi.mock('views/utils/selectors', async () => import('../preview/adapters/host-selectors'))

import { createHenseiState } from '../preview/fixtures'
import {
  createScenarioEnvironment,
  defaultTheme,
  Providers,
} from '../preview/scenario'
import { onInitData, onLoadStart, onReady } from '../src/redux'
import { HenseiNikkiApp } from '../src/views'

afterEach(() => {
  cleanup()
})

const renderApp = (records?: Record<string, any>) => {
  const env = createScenarioEnvironment(createHenseiState(records), 'en-US')
  return {
    env,
    ...render(
      <Providers environment={env} theme={defaultTheme}>
        <HenseiNikkiApp />
      </Providers>,
    ),
  }
}

describe('HenseiNikkiApp UI workflows', () => {
  it('renders empty state when no compositions exist', () => {
    renderApp({})
    expect(
      screen.getByRole('heading', { name: 'No compositions saved yet' }),
    ).toBeTruthy()
  })

  it('edits and renames a composition while keeping it selected', () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))

    const titleInput = screen.getByLabelText('Title') as HTMLInputElement
    fireEvent.change(titleInput, { target: { value: 'Renamed Fleet' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      screen.getByText('Renamed Fleet', { selector: 'h1' }),
    ).toBeTruthy()
  })

  it('prevents renaming onto an existing composition title', () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    const titleInput = screen.getByLabelText('Title') as HTMLInputElement
    fireEvent.change(titleInput, { target: { value: 'E-4 Escort' } })

    const saveBtn = screen.getByRole('button', {
      name: 'Save',
    }) as HTMLButtonElement
    expect(saveBtn.disabled).toBe(true)
    expect(
      screen.getByText('Another composition already uses "E-4 Escort"'),
    ).toBeTruthy()
  })

  it('adds a composition preserving spaces while typing', () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    const titleInput = screen.getByLabelText('Title') as HTMLInputElement
    fireEvent.change(titleInput, { target: { value: 'My Test Fleet' } })
    expect(titleInput.value).toBe('My Test Fleet')

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(
      screen.getByText('My Test Fleet', { selector: 'h1' }),
    ).toBeTruthy()
  })

  it('disables empty live fleets and refuses saving when no ship is selected', () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    const thirdCheckbox = screen.getByLabelText('Third Fleet') as HTMLInputElement
    expect(thirdCheckbox.disabled).toBe(true)

    const firstCheckbox = screen.getByLabelText('First Fleet') as HTMLInputElement
    fireEvent.click(firstCheckbox)
    const titleInput = screen.getByLabelText('Title') as HTMLInputElement
    fireEvent.change(titleInput, { target: { value: 'Empty Attempt' } })
    const saveBtn = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement
    expect(saveBtn.disabled).toBe(true)
  })

  it('disables mutations when persistence is not ready or failed', () => {
    const state = createHenseiState()
    state.ext['poi-plugin-hensei-nikki']._.error = 'corrupt'
    state.ext['poi-plugin-hensei-nikki']._.ready = false
    const env = createScenarioEnvironment(state, 'en-US')
    render(
      <Providers environment={env} theme={defaultTheme}>
        <HenseiNikkiApp />
      </Providers>,
    )
    expect(
      screen.getByText(/saving is paused to protect existing data/i),
    ).toBeTruthy()
    expect(
      (screen.getByRole('button', { name: 'Add' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
    expect(
      (screen.getByRole('button', { name: 'Edit' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
    expect(
      (screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
  })

  it('closes delete confirmation when account switches so wrong account record is never deleted', async () => {
    const { env } = renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('alertdialog')).toBeTruthy()

    act(() => {
      env.store.dispatch(onLoadStart('account-B'))
      env.store.dispatch(
        onInitData({
          'Account B Fleet': { version: 'poi-h-v1', fleets: [] },
        }),
      )
      env.store.dispatch(onReady())
    })

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull()
    })
    expect(
      screen.getByText('Account B Fleet', { selector: 'h1' }),
    ).toBeTruthy()
  })
})
