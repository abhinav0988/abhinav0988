#!/usr/bin/env node
/**
 * Builds docs/mobile/02_API_ENDPOINT_MATRIX.md from the real API router and a static scan of the
 * mobile source. Exits non-zero when the app calls a path the API does not define.
 *
 * Run from apps/mobile: `pnpm endpoint-matrix` (uses jiti to load the API's TypeScript).
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const MOBILE = join(HERE, '..');
const ROOT = join(MOBILE, '..', '..');
const SRC = join(MOBILE, 'src');
const OUT = join(ROOT, 'docs', 'mobile', '02_API_ENDPOINT_MATRIX.md');

const { app } = await import(join(ROOT, 'apps', 'api', 'src', 'index.ts'));

const routes = [];
const seen = new Set();
for (const r of app.routes) {
  if (r.method === 'ALL' || !r.path.startsWith('/api/')) continue;
  const key = `${r.method} ${r.path}`;
  if (seen.has(key)) continue;
  seen.add(key);
  routes.push({ method: r.method, path: r.path.slice(4), uses: [] });
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === '__tests__' || name === 'test' ? [] : walk(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

/** `/a/${x}/b?y=1` → `/a/:p/b` */
function normalise(raw) {
  return raw.replace(/\$\{[^}]*\}/g, ':p').split('?')[0].replace(/\/+$/, '') || '/';
}

const METHOD = { get: 'GET', post: 'POST', patch: 'PATCH', put: 'PUT', del: 'DELETE', upload: 'POST', useGet: 'GET' };
const calls = [];
const unresolved = [];

for (const file of walk(SRC)) {
  const text = readFileSync(file, 'utf8');
  const rel = relative(MOBILE, file);
  if (rel === join('src', 'core', 'api', 'client.ts') || rel === join('src', 'core', 'api', 'useGet.ts')) continue;
  const lineOf = (i) => text.slice(0, i).split('\n').length;

  const callRe = /\b(?:api\.(get|post|patch|put|del|upload)|(useGet))\s*(?:<[^()]*?>)?\(\s*(['"`])(.*?)\3/gs;
  for (const m of text.matchAll(callRe)) {
    const fn = m[1] ?? m[2];
    const raw = m[4];
    const where = `${rel}:${lineOf(m.index)}`;
    if (raw.startsWith('${')) unresolved.push(`${where} ${METHOD[fn]} ${raw}`);
    else calls.push({ method: METHOD[fn], path: normalise(raw), via: where });
  }
  for (const m of text.matchAll(/\b(?:api\.(?:get|post|patch|put|del|upload)|useGet)\s*(?:<[^()]*?>)?\(\s*([A-Za-z_][\w.!]*)/g)) {
    unresolved.push(`${rel}:${lineOf(m.index)} ${m[1]}`);
  }

  // Generic resource configs: list/detail/create/update/delete through features/resources/hooks.ts.
  const parts = text.split(/(?=\bendpoint:\s*['"`])/);
  for (const part of parts.slice(1)) {
    const ep = /^endpoint:\s*(['"`])(.*?)\1/.exec(part)[2];
    const block = part.split(/\n(?:export )?const \w+/)[0];
    const via = `${rel} (resource config ${ep})`;
    calls.push({ method: 'GET', path: ep, via });
    if (!/fetchItem\s*:/.test(block)) calls.push({ method: 'GET', path: `${ep}/:p`, via });
    if (!/canCreate:\s*false/.test(block)) calls.push({ method: 'POST', path: ep, via });
    calls.push({ method: 'PATCH', path: `${ep}/:p`, via });
    if (!/canDelete:\s*false/.test(block)) {
      const custom = /deletePath:\s*\([^)]*\)\s*=>\s*`([^`]*)`/.exec(block);
      calls.push({ method: 'DELETE', path: custom ? normalise(custom[1]) : `${ep}/:p`, via });
    }
  }

  for (const m of text.matchAll(/<StatStrip(?:<[^>]*>)?\s[^>]*?\bpath=(['"])(.*?)\1/gs)) {
    calls.push({ method: 'GET', path: normalise(m[2]), via: `${rel}:${lineOf(m.index)} (StatStrip)` });
  }
  for (const m of text.matchAll(/<Milestones\s+base=(['"])(.*?)\1/g)) {
    const via = `${rel}:${lineOf(m.index)} (milestones)`;
    calls.push({ method: 'POST', path: `${m[2]}/:p/milestones`, via });
    calls.push({ method: 'PATCH', path: `${m[2]}/milestones/:p`, via });
    calls.push({ method: 'DELETE', path: `${m[2]}/milestones/:p`, via });
  }
  if (/\bfileRequest\(/.test(text) && !rel.endsWith(join('core', 'api', 'client.ts'))) {
    calls.push({ method: 'GET', path: '/files/:p', via: `${rel} (fileRequest)` });
  }
}

function matches(route, call) {
  if (route.method !== call.method) return false;
  const r = route.path.split('/');
  const c = call.path.split('/');
  for (let i = 0; i < r.length; i++) {
    if (r[i] === '*') return c.length > i;
    if (i >= c.length) return false;
    if (r[i].startsWith(':') || c[i] === ':p') continue;
    if (r[i] !== c[i]) return false;
  }
  return r.length === c.length;
}

const invented = [];
for (const call of calls) {
  // Prefer routes whose parameters line up with the call's dynamic segments, so `/tasks/today`
  // does not also count as `/tasks/:id` and `/tasks/${id}` does not count as `/tasks/today`.
  const hits = routes.filter((r) => matches(r, call));
  const shape = (p) => p.split('/').map((s) => (s.startsWith(':') ? ':' : s));
  const callShape = shape(call.path).join('/');
  const aligned = hits.filter((r) => shape(r.path).join('/') === callShape);
  const chosen = aligned.length ? aligned : hits;
  if (!chosen.length) invented.push(call);
  for (const r of chosen) if (!r.uses.includes(call.via)) r.uses.push(call.via);
}

/** Why a route is intentionally not called by the app. Unused routes missing here are flagged. */
const WHY_UNUSED = {
  'GET /health': 'Infrastructure health check; not a user feature (the website does not call it either).',
  'GET /auth/capabilities': 'Only tells the website which OAuth buttons to show. Mobile OAuth is a documented gap (08_PENDING_FEATURES.md).',
  'GET /auth/oauth/:provider': 'Browser redirect OAuth flow with cookie state; needs a reviewed mobile redirect design before use. Documented gap.',
  'GET /auth/oauth/:provider/callback': 'Server-side OAuth callback; part of the same documented gap.',
  'GET /me/preferences': 'Preferences arrive with GET /me; the website also never calls this route.',
  'GET /assessments': 'The website only records assessments (POST, used by mobile too); neither client lists them.',
  'POST /tags': 'Tags are created implicitly when saving a record with new tag names; the website does not call it either.',
  'PATCH /tags/:id': 'No tag-management screen exists on the website.',
  'DELETE /tags/:id': 'No tag-management screen exists on the website.',
  'GET /activities': 'The website does not call it; recent activity reaches both clients through /dashboard.',
  'GET /journal/summary': 'The website does not call it.',
  'GET /weak-points/stats': 'The website does not call it; weak-point counts reach both clients through the dashboard endpoints.',
};

const used = routes.filter((r) => r.uses.length);
const unused = routes.filter((r) => !r.uses.length);
const unexplained = unused.filter((r) => !WHY_UNUSED[`${r.method} ${r.path}`]);
const esc = (s) => s.replace(/\|/g, '\\|');

const lines = [
  '# 02 — API endpoint matrix',
  '',
  '> Generated by `apps/mobile/scripts/endpoint-matrix.mjs` — do not edit by hand. Re-run with',
  '> `pnpm --filter mobile endpoint-matrix` after changing API routes or mobile API calls.',
  '',
  'Source of truth: the routes registered on the Hono app in `apps/api/src/index.ts` (read at runtime',
  'from `app.routes`), matched against a static scan of `apps/mobile/src` (API calls, generic resource',
  'configs, milestones and file downloads). The mobile app uses only these existing endpoints; no',
  'endpoints were added to the backend for mobile.',
  '',
  '## Summary',
  '',
  `- API routes: **${routes.length}**`,
  `- Used by mobile: **${used.length}**`,
  `- Not used by mobile: **${unused.length}** (${unexplained.length} without a recorded reason)`,
  `- Mobile calls with no matching API route: **${invented.length}**`,
  `- Call sites the scanner could not resolve statically: **${unresolved.length}**`,
  '',
  'Limitations: methods and paths are inferred from source text. Calls that build their path from a',
  'variable are listed under "unresolved" and were reviewed by hand. A route marked used is called',
  'by at least one code path; that does not by itself prove the screen was exercised on a device.',
  '',
  '## Mobile calls with no matching API route',
  '',
  ...(invented.length ? invented.map((c) => `- \`${c.method} ${c.path}\` — ${c.via}`) : ['None.']),
  '',
  '## Routes the app does not call',
  '',
  '| Route | Reason |',
  '| --- | --- |',
  ...unused.map((r) => `| \`${r.method} ${esc(r.path)}\` | ${esc(WHY_UNUSED[`${r.method} ${r.path}`] ?? '**UNEXPLAINED — review**')} |`),
  '',
  '## Unresolved call sites (reviewed manually)',
  '',
  ...(unresolved.length ? unresolved.map((u) => `- \`${u}\``) : ['None.']),
  '',
  '## Routes',
  '',
  '| Method | Path | Mobile usage |',
  '| --- | --- | --- |',
  ...routes.map((r) => `| ${r.method} | \`${esc(r.path)}\` | ${r.uses.length ? esc(r.uses.join('<br>')) : '**not used**'} |`),
  '',
];
writeFileSync(OUT, lines.join('\n'));
console.log(`routes=${routes.length} used=${used.length} unused=${unused.length} invented=${invented.length} unresolved=${unresolved.length}`);
for (const c of invented) console.error(`NO ROUTE: ${c.method} ${c.path} (${c.via})`);
for (const r of unexplained) console.warn(`UNUSED WITHOUT REASON: ${r.method} ${r.path}`);
if (invented.length) process.exit(1);
