import type { Meta, StoryObj } from '@storybook/react-vite'

import { createHenseiState } from '../preview/fixtures'
import { HenseiNikkiApp } from '../src/views'

const meta: Meta<typeof HenseiNikkiApp> = {
  title: 'HenseiNikki/Views',
  component: HenseiNikkiApp,
}

export default meta

type Story = StoryObj<typeof HenseiNikkiApp>

export const DefaultDark: Story = {
  parameters: {
    henseiNikki: {
      theme: 'dark',
      language: 'en-US',
      dimensions: { width: 840, height: 640 },
    },
  },
}

export const DefaultLight: Story = {
  parameters: {
    henseiNikki: {
      theme: 'light',
      language: 'en-US',
      dimensions: { width: 840, height: 640 },
    },
  },
}

export const NarrowPanel: Story = {
  parameters: {
    henseiNikki: {
      theme: 'dark',
      language: 'en-US',
      dimensions: { width: 400, height: 680 },
    },
  },
}

export const WidePanel: Story = {
  parameters: {
    henseiNikki: {
      theme: 'dark',
      language: 'en-US',
      dimensions: { width: 1020, height: 700 },
    },
  },
}

export const EmptyState: Story = {
  parameters: {
    henseiNikki: {
      state: createHenseiState({}),
      theme: 'dark',
      language: 'en-US',
      dimensions: { width: 720, height: 520 },
    },
  },
}

export const JapaneseLocale: Story = {
  parameters: {
    henseiNikki: {
      theme: 'dark',
      language: 'ja-JP',
      dimensions: { width: 840, height: 640 },
    },
  },
}

export const ChineseLocale: Story = {
  parameters: {
    henseiNikki: {
      theme: 'dark',
      language: 'zh-CN',
      dimensions: { width: 840, height: 640 },
    },
  },
}
