/** Read-only visual sweep against local servers. Run after the existing Playwright auth setup. */
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '../../..');
const out = resolve(root, 'docs/design/evidence/web');
mkdirSync(out, { recursive: true });
const mainRoutes = ['/', '/companies', '/applications', '/interviews', '/salary-intelligence', '/study-plan', '/daily-log', '/targets', '/schedule', '/tasks', '/analytics', '/calendar', '/notes', '/resources', '/dev', '/code-changes', '/journal', '/weak-points', '/communication', '/settings'];
const detailed = process.argv.includes('--details');
const accessibility = process.argv.includes('--a11y');
const routes = detailed ? [
  '/settings', ...['profileInfo','account','notifications','preferences','connections','data','appearance'].map(tab => `/settings?tab=${tab}`),
  ...['calendar','missed','plans','progress','reports','routines','review'].map(tab => `/schedule?tab=${tab}`),
  ...['profile','market','offers','practice','roadmap'].map(tab => `/salary-intelligence?tab=${tab}`),
  ...['companies','applications','interviews','study-plan','daily-log','targets','tasks','notes','resources','code-changes','journal','weak-points','communication'].map(route => `/${route}?new=1`),
] : mainRoutes;
const browser = await chromium.launch();
const context = await browser.newContext({ storageState: resolve(root, 'apps/web/e2e/.auth/user.json') });
const page = await context.newPage();
const results = [];
try {
  for (const theme of ['light', 'dark']) {
    for (const width of (accessibility ? [1440] : detailed ? [360, 390, 1440] : [360, 390, 768, 1024, 1280, 1440, 1920])) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of routes) {
        await page.goto(`http://127.0.0.1:5173${route}`, { waitUntil: 'domcontentloaded' });
        await page.locator('main h1').waitFor();
        console.log(theme, width, route);
        await page.evaluate((mode) => {
          document.documentElement.classList.toggle('dark', mode === 'dark');
          document.documentElement.style.colorScheme = mode;
        }, theme);
        await page.waitForTimeout(180);
        const violations = accessibility ? (await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations.map(v => ({ rule: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ target:n.target, summary:n.failureSummary })) })) : undefined;
        const layout = await page.evaluate(() => {
          const heading = document.querySelector('main h1');
          const box = heading.getBoundingClientRect();
          return { overflow: document.documentElement.scrollWidth > innerWidth + 1, headingFits: box.x >= 0 && box.right <= innerWidth, heroHeight: document.querySelector('.page-hero')?.getBoundingClientRect().height };
        });
        const name = route === '/' ? 'dashboard' : route.slice(1).replace(/[?=]/g, '-');
        const screenshot = (width === 1440 && theme === 'light') || (width === 390 && theme === 'dark');
        if (screenshot) await page.screenshot({ path: resolve(out, `${name}-${theme}-${width}.png`), animations: 'disabled' });
        results.push({ route, theme, width, ...layout, screenshot, violations });
      }
    }
  }
  writeFileSync(resolve(out, accessibility ? 'accessibility-results.json' : detailed ? 'detail-layout-results.json' : 'layout-results.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify({ checks: results.length, failures: results.filter((r) => r.overflow || !r.headingFits || r.violations?.length) }));
} finally { await browser.close(); }
