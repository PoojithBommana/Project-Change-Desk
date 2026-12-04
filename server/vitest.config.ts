import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 180_000,
    globalSetup: './src/tests/globalSetup.ts',
    setupFiles: ['./src/tests/setup.ts'],
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-jwt-secret-please-change',
      CLIENT_URL: 'http://localhost:5173',
      OPENAI_API_KEY: '',
      OPENAI_MODEL: 'gpt-4o-mini',
    },
  },
});
