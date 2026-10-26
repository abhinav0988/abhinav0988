// Shared single-login session for local pass-2 audit scripts (avoids the auth rate limiter).
import fs from 'node:fs';
const statePath = '/tmp/progressstack-pass2-state.json';
export async function authedContext(browser, opts) {
  if (!fs.existsSync(statePath)) {
    const acc = JSON.parse(fs.readFileSync('/tmp/progressstack-pass2-account.json', 'utf8'));
    const c = await browser.newContext({ baseURL: 'http://127.0.0.1:5173' });
    const r = await c.request.post('/api/auth/login', { data: acc });
    if (!r.ok()) throw new Error('login ' + r.status());
    fs.writeFileSync(statePath, JSON.stringify(await c.storageState()), { mode: 0o600 });
    await c.close();
  }
  return browser.newContext({ baseURL: 'http://127.0.0.1:5173', storageState: statePath, ...opts });
}
