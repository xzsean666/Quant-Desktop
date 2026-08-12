import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    exclude: ['**/node_modules/**', 'tests/e2e/**', 'tests/visual/**', 'dist/**'],
    alias: {
      '@quant/shared': path.resolve(__dirname, 'packages/shared/src/index.ts'),
      '@quant/license': path.resolve(__dirname, 'packages/license/src/index.ts'),
      '@quant/database': path.resolve(__dirname, 'packages/database/src/index.ts'),
      '@quant/auth': path.resolve(__dirname, 'packages/auth/src/index.ts'),
      '@quant/storage': path.resolve(__dirname, 'packages/storage/src/index.ts'),
      '@quant/trading': path.resolve(__dirname, 'packages/trading/src/index.ts'),
    },
  },
});
