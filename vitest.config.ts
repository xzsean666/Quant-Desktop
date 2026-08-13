import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    exclude: ['**/node_modules/**', 'tests/e2e/**', 'tests/visual/**', 'dist/**'],
    alias: [
      { find: /^@quant\/shared$/, replacement: path.resolve(__dirname, 'packages/shared/src/index.ts') },
      { find: /^@quant\/license$/, replacement: path.resolve(__dirname, 'packages/license/src/index.ts') },
      { find: /^@quant\/database$/, replacement: path.resolve(__dirname, 'packages/database/src/index.ts') },
      { find: /^@quant\/auth$/, replacement: path.resolve(__dirname, 'packages/auth/src/index.ts') },
      { find: /^@quant\/storage$/, replacement: path.resolve(__dirname, 'packages/storage/src/index.ts') },
      { find: /^@quant\/trading$/, replacement: path.resolve(__dirname, 'packages/trading/src/index.ts') },
      { find: /^@quant\/desktop-runtime$/, replacement: path.resolve(__dirname, 'packages/desktop-runtime/src/index.ts') },
    ],
  },
});
