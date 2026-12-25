import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// Separate browser Vitest config for Storybook stories so it never inherits
// the Node/jsdom setup (tests/setup.ts). Host aliases are applied inside
// `.storybook/main.ts` so Storybook's own Node modules keep real `node:*` imports.
export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          storybookTest({
            configDir: path.join(dirname, '.storybook'),
          }),
        ],
        test: {
          name: 'storybook',
          setupFiles: [path.join(dirname, 'tests/browser-console.setup.ts')],
          api: {
            host: '127.0.0.1',
            port: 5176,
          },
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
            screenshotFailures: true,
            trace: {
              mode: 'retain-on-failure',
              tracesDir: path.join(dirname, '.vitest/traces'),
            },
          },
        },
      },
    ],
  },
})
