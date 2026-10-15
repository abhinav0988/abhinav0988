import { API_BASE, REQUEST_TIMEOUT_MS } from '../config';
import { tokenStore } from '../auth/tokenStore';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string[] | undefined>,
    /** Machine-readable reason, e.g. `reauth_required`. */
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
  get isNetwork() {
    return this.status === 0;
  }
  get isUnauthorized() {
    return this.status === 401;
  }
}

export type Query = Record<string, string | number | boolean | null | undefined>;

export function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${path}${path.includes('?') ? '&' : '?'}${qs}` : path;
}

let onUnauthorized: (() => void) | null = null;
/** Called once per 401 on an authenticated request so the session layer can sign out. */
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

export function errorMessage(data: unknown, fallback: string): string {
  const raw = data && typeof data === 'object' && 'error' in data ? (data as { error: unknown }).error : null;
  if (typeof raw === 'string' && raw) return raw;
  if (raw && typeof raw === 'object' && typeof (raw as { message?: unknown }).message === 'string') return (raw as { message: string }).message;
  return fallback;
}

/** User-facing message for anything thrown by a request or a mutation. */
export function describeError(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  return 'Something went wrong. Try again.';
}

type Body = unknown;

async function request<T>(method: string, path: string, body?: Body): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const token = await tokenStore.get();
  const headers: Record<string, string> = { Accept: 'application/json', 'X-Auth-Mode': 'token' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      // Cookies are never used by the app; the bearer token is the only credential.
      credentials: 'omit',
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    const aborted = e instanceof Error && e.name === 'AbortError';
    throw new ApiError(0, aborted ? 'The server took too long to respond. Try again.' : 'Network error. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401 && token && !path.startsWith('/auth/login') && !path.startsWith('/auth/signup')) onUnauthorized?.();
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    const d = data as { fields?: Record<string, string[]>; code?: string } | null;
    throw new ApiError(res.status, errorMessage(data, `Request failed (${res.status})`), d?.fields, d?.code);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', withQuery(path, query)),
  post: <T>(path: string, body?: Body) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: Body) => request<T>('PATCH', path, body),
  put: <T>(path: string, body: Body) => request<T>('PUT', path, body),
  del: <T = { ok: boolean }>(path: string, body?: Body) => request<T>('DELETE', path, body),
  upload: <T>(path: string, form: FormData) => request<T>('POST', path, form),
};

/** Authenticated URL + headers for downloading a stored file (`/api/files/<key>`). */
export async function fileRequest(key: string) {
  const token = await tokenStore.get();
  return { uri: `${API_BASE}/files/${key}`, headers: token ? { Authorization: `Bearer ${token}` } : undefined };
}
