import { type Page, type ConsoleMessage } from '@playwright/test';

const ALLOWED = [/Download the React DevTools/i, /\[vite\]/i, /favicon/i];

/** Fail the test when unexpected console.error / pageerror events fire. */
export function trackRuntimeErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (ALLOWED.some((re) => re.test(text))) return;
    // Failed network for intentionally intercepted routes is OK if test controls it
    if (/Failed to load resource/i.test(text) && /500|404|Failed/.test(text)) return;
    errors.push(`console.error: ${text}`);
  });
  return {
    assertClean() {
      if (errors.length) throw new Error(`Unexpected runtime errors:\n${errors.join('\n')}`);
    },
    errors,
  };
}
