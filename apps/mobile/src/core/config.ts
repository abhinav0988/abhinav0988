import { Platform } from 'react-native';

/**
 * Origin of the ProgressStack API (the same Cloudflare Worker the website uses).
 * `EXPO_PUBLIC_API_URL` is a public build-time value, never a secret. Development falls back to
 * the local `wrangler dev` server; the Android emulator reaches the host machine at 10.0.2.2.
 */
const DEV_FALLBACK = Platform.OS === 'android' ? 'http://10.0.2.2:8787' : 'http://127.0.0.1:8787';
const PRODUCTION = 'https://progressstack.blobforges.workers.dev';

export function resolveApiOrigin(envValue: string | undefined, isDev: boolean): string {
  const raw = (envValue ?? '').trim().replace(/\/+$/, '');
  if (raw) {
    if (!/^https?:\/\//.test(raw)) throw new Error('EXPO_PUBLIC_API_URL must start with http:// or https://');
    if (!isDev && raw.startsWith('http://')) throw new Error('Release builds must use an https API URL');
    return raw;
  }
  return isDev ? DEV_FALLBACK : PRODUCTION;
}

export const API_ORIGIN = resolveApiOrigin(process.env.EXPO_PUBLIC_API_URL, __DEV__);
export const API_BASE = `${API_ORIGIN}/api`;

/** Requests that take longer than this are aborted and surfaced as a network error. */
export const REQUEST_TIMEOUT_MS = 20_000;
