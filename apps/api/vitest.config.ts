import { fileURLToPath } from 'node:url';
import { defineWorkersConfig, readD1Migrations } from '@cloudflare/vitest-pool-workers/config';

// Tests run inside workerd with a real (local) D1 and R2. Bindings are declared here instead of
// reading wrangler.jsonc so tests don't need the built SPA (`../web/dist`) or a Cloudflare account.
export default defineWorkersConfig(async () => {
  const migrations = await readD1Migrations(fileURLToPath(new URL('./migrations', import.meta.url)));
  return {
    test: {
      setupFiles: ['./test/setup.ts'],
      poolOptions: {
        workers: {
          singleWorker: true,
          main: './src/index.ts',
          miniflare: {
            // Highest date supported by the workerd bundled with the test pool.
            compatibilityDate: '2026-03-01',
            compatibilityFlags: ['nodejs_compat'],
            d1Databases: ['DB'],
            r2Buckets: ['FILES'],
            bindings: {
              TEST_MIGRATIONS: migrations,
              SESSION_TTL_DAYS: '30',
              RETURN_RESET_TOKEN: '1',
              APP_URL: 'http://localhost',
            },
          },
        },
      },
    },
  };
});
