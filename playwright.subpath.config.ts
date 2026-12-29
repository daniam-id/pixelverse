import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// Runs the base-path-aware specs against the Pages subpath build (`npm run build:pages`):
//   PW_BASE_PATH=/pixelverse npx playwright test --config playwright.subpath.config.ts tests/e2e/m4.spec.ts tests/e2e/m5.spec.ts tests/e2e/v3.spec.ts
export default defineConfig({
  ...base,
  use: { ...(base.use ?? {}), baseURL: 'http://127.0.0.1:4417' },
  webServer: {
    command: 'BASE_PATH=/pixelverse PORT=4417 node scripts/serve-out.mjs',
    url: 'http://127.0.0.1:4417/pixelverse/',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
