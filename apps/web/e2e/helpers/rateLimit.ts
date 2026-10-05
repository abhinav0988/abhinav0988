import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const apiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../api');

/** Clears D1 rate_limits so disposable E2E signups are not blocked by signup:ip (5/hour). */
export function clearAuthRateLimits() {
  const base = process.env.E2E_BASE_URL ?? '';
  // Only wipe the local D1 bucket — never run against remote production.
  if (base && !/127\.0\.0\.1|localhost/i.test(base)) return;
  try {
    execSync(
      'pnpm exec wrangler d1 execute progress_stack --local --command "DELETE FROM rate_limits"',
      { cwd: apiRoot, stdio: 'ignore' },
    );
  } catch {
    // Local wrangler may be unavailable during pure remote smoke runs.
  }
}
