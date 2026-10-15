/** Parses a JSON route param written by our own navigation calls; anything malformed is ignored. */
export function parseJsonParam<T extends object = Record<string, unknown>>(raw: string | string[] | undefined): T | undefined {
  const s = Array.isArray(raw) ? raw[0] : raw;
  if (!s) return undefined;
  try {
    const v: unknown = JSON.parse(s);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as T) : undefined;
  } catch {
    return undefined;
  }
}
