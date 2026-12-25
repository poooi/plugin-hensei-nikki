import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { HenseiNikkiApp } from '../src/views'

const meta: Meta<typeof HenseiNikkiApp> = {
  title: 'HenseiNikki/Workflows',
  component: HenseiNikkiApp,
  parameters: {
    henseiNikki: {
      theme: 'dark',
      language: 'en-US',
      dimensions: { width: 840, height: 680 },
    },
  },
}

export default meta

type Story = StoryObj<typeof HenseiNikkiApp>

export const SearchAndSwitchWideSidebar: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await waitFor(() => {
      expect(canvasElement.querySelector('[data-split-layout]')).toBeTruthy()
    })

    const searchInput = await canvas.findByLabelText(
      'Search title, note, ship, or equip',
    )
    await userEvent.type(searchInput, 'murata')

    await waitFor(() => {
      expect(canvas.getByRole('button', { name: /3-5 North/i })).toBeTruthy()
    })

    await userEvent.clear(searchInput)
    await userEvent.type(searchInput, 'yahagi')
    const option = await canvas.findByRole('button', { name: /E-4 Escort/i })
    await userEvent.click(option)

    await waitFor(() => {
      expect(canvas.getByText('E-4 Escort', { selector: 'h1' })).toBeTruthy()
    })
  },
}

export const SearchAndSwitchNarrowPopover: Story = {
  parameters: {
    henseiNikki: {
      theme: 'dark',
      language: 'en-US',
      dimensions: { width: 420, height: 680 },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)

    const trigger = canvasElement.querySelector(
      '[data-record-picker-trigger]',
    ) as HTMLButtonElement
    await userEvent.click(trigger)

    const searchInput = await body.findByLabelText(
      'Search title, note, ship, or equip',
    )
    await userEvent.type(searchInput, 'yahagi')
    const option = await body.findByRole('button', { name: /E-4 Escort/i })
    await userEvent.click(option)

    await waitFor(() => {
      expect(canvas.getByText('E-4 Escort', { selector: 'h1' })).toBeTruthy()
    })
  },
}

export const FleetTabsAndDetailPopovers: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)

    // Verify visible active tabpanel cards never overflow horizontally.
    const activePanel1 = canvas.getByRole('tabpanel')
    const cards1 = Array.from(activePanel1.querySelectorAll('[data-ship-id]'))
    expect(cards1.length).toBeGreaterThan(0)
    for (const card of cards1) {
      expect(card.clientWidth).toBeGreaterThan(0)
      expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth + 1)
    }

    const fpTrigger = activePanel1.querySelector(
      '[data-fp-trigger]',
    ) as HTMLButtonElement
    await userEvent.click(fpTrigger)
    await waitFor(() => {
      expect(body.getByText('Bonus excluded')).toBeTruthy()
    })
    await userEvent.click(fpTrigger)

    const tabII = canvas.getByRole('tab', { name: 'II' })
    await userEvent.click(tabII)
    await waitFor(() => {
      expect(tabII.getAttribute('aria-selected')).toBe('true')
    })

    const activePanel2 = canvas.getByRole('tabpanel')
    expect(activePanel2.querySelector('[data-ship-id="594"]')).toBeTruthy()
    expect(activePanel2.querySelector('[data-ship-id="541"]')).toBeNull()

    const losTrigger = activePanel2.querySelector(
      '[data-los-trigger]',
    ) as HTMLButtonElement
    await userEvent.click(losTrigger)
    await waitFor(() => {
      expect(body.getByText('Formula 33')).toBeTruthy()
    })
  },
}

export const EditRenameStaysSelected: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Edit' }))

    const titleInput = canvas.getByLabelText('Title') as HTMLInputElement
    await userEvent.clear(titleInput)
    await userEvent.type(titleInput, '5-5 Renamed Fleet')

    const noteInput = canvas.getByLabelText('Note') as HTMLTextAreaElement
    await userEvent.clear(noteInput)
    await userEvent.type(noteInput, 'Updated tactical note')

    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(
        canvas.getByText('5-5 Renamed Fleet', { selector: 'h1' }),
      ).toBeTruthy()
      const noteCard = canvasElement.querySelector('[data-record-note]')
      expect(noteCard?.textContent).toBe('Updated tactical note')
    })
  },
}

export const DuplicateRecord: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Duplicate' }))

    await waitFor(() => {
      expect(
        canvas.getByText('5-5 Monthly Fleet_1', { selector: 'h1' }),
      ).toBeTruthy()
    })
  },
}

export const ExportAndCopyCode: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Export' }))

    const select = canvas.getByLabelText('Format') as HTMLSelectElement
    await userEvent.selectOptions(select, 'thirdparty')

    const textarea = canvasElement.querySelector(
      '[data-export-textarea]',
    ) as HTMLTextAreaElement
    expect(JSON.parse(textarea.value).version).toBe(4)
    expect(JSON.parse(textarea.value).f1.s1.items.ix.id).toBe(129)

    await userEvent.click(canvas.getByRole('button', { name: 'Copy' }))
    await waitFor(() => {
      expect(canvas.getByRole('button', { name: 'Copied' })).toBeTruthy()
    })
  },
}

export const DeleteWithConfirmation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)

    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }))
    const dialog = await body.findByRole('alertdialog')
    const confirmBtn = within(dialog).getByRole('button', { name: 'Delete' })
    await userEvent.click(confirmBtn)

    await waitFor(() => {
      expect(canvas.getByText('E-4 Escort', { selector: 'h1' })).toBeTruthy()
    })
  },
}

export const AddFromLiveFleetsWithSpaces: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Add' }))

    const titleInput = canvas.getByLabelText('Title') as HTMLInputElement
    await userEvent.type(titleInput, 'My Live Fleet')
    expect(titleInput.value).toBe('My Live Fleet')

    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(canvas.getByText('My Live Fleet', { selector: 'h1' })).toBeTruthy()
    })
  },
}

export const ImportFromDeckBuilderCode: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Add' }))
    await userEvent.click(canvas.getByRole('tab', { name: 'From code' }))

    const codeInput = canvas.getByRole('textbox', {
      name: 'From code',
    }) as HTMLTextAreaElement
    const payload = JSON.stringify({
      version: 4,
      f1: {
        s1: {
          id: 541,
          lv: 120,
          items: {
            i2: { id: 128, rf: 6 },
            ix: { id: 129, rf: 0 },
          },
        },
      },
    })
    await userEvent.click(codeInput)
    await userEvent.paste(payload)

    const titleInput = canvas.getByLabelText('Title') as HTMLInputElement
    await userEvent.type(titleInput, 'DeckBuilder Import')

    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(
        canvas.getByText('DeckBuilder Import', { selector: 'h1' }),
      ).toBeTruthy()
      expect(canvasElement.querySelector('[data-extra="true"]')).toBeTruthy()
    })
  },
}

export const PreservesDraftAcrossResizeAndTabSwitch: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    // 1. Edit draft survives resizing across the 760px split breakpoint.
    await userEvent.click(canvas.getByRole('button', { name: 'Edit' }))
    const editTitle = canvas.getByLabelText('Title') as HTMLInputElement
    await userEvent.clear(editTitle)
    await userEvent.type(editTitle, 'draft-kept-on-resize')

    const root = canvasElement.querySelector('#HenseiNikki') as HTMLElement
    root.style.width = '420px'
    await waitFor(() => {
      expect(
        canvasElement.querySelector('[data-record-picker-trigger]'),
      ).toBeTruthy()
    })
    expect((canvas.getByLabelText('Title') as HTMLInputElement).value).toBe(
      'draft-kept-on-resize',
    )

    root.style.width = ''
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))

    // 2. Checked live fleets survive switching AddComposition tabs.
    await userEvent.click(canvas.getByRole('button', { name: 'Add' }))
    const second = canvas.getByRole('checkbox', {
      name: 'Second Fleet',
    }) as HTMLInputElement
    await userEvent.click(second)
    expect(second.checked).toBe(true)

    await userEvent.click(canvas.getByRole('tab', { name: 'From code' }))
    await userEvent.click(
      canvas.getByRole('tab', { name: 'From current fleets' }),
    )
    const secondAfter = canvas.getByRole('checkbox', {
      name: 'Second Fleet',
    }) as HTMLInputElement
    expect(secondAfter.checked).toBe(true)
  },
}
