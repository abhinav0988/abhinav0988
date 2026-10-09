export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string[] | undefined>,
    /** Machine-readable reason, e.g. `reauth_required`. */
    public code?: string,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;

export function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    throw new ApiError(0, offline ? 'You appear to be offline. Check your connection and try again.' : 'Network error. Check your connection and try again.');
  }
  if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.();
  const text = await res.text();
  const data = text ? (() => { try { return JSON.parse(text); } catch { return text; } })() : null;
  if (!res.ok) {
    const raw = data && typeof data === 'object' && 'error' in data ? data.error : null;
    const message =
      (typeof raw === 'string' && raw) ||
      (raw && typeof raw === 'object' && typeof raw.message === 'string' && raw.message) ||
      res.statusText ||
      `Request failed (${res.status})`;
    throw new ApiError(res.status, message, data?.fields, data?.code);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', withQuery(path, query)),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  del: <T = { ok: boolean }>(path: string, body?: unknown) => request<T>('DELETE', path, body),
  upload: <T>(path: string, form: FormData) => request<T>('POST', path, form),
};

export const fileUrl = (key: string | null | undefined) => (key ? `/api/files/${key}` : null);
