import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const apiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../api');

/** Clears D1 rate_limits so disposable E2E signups are not blocked by signup:ip (5/hour). */
export function clearAuthRateLimits() {
  execSync(
    'pnpm exec wrangler d1 execute progress_stack --local --command "DELETE FROM rate_limits"',
    { cwd: apiRoot, stdio: 'ignore' },
  );
}
