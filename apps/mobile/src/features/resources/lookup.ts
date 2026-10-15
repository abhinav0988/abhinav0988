import type { ResourceConfig } from './types';

/**
 * Indirection so field controls can resolve relation sources without importing the registry
 * (which imports every config and would create an import cycle).
 */
let lookup: (key: string) => ResourceConfig | undefined = () => undefined;

export function setResourceLookup(fn: (key: string) => ResourceConfig | undefined) {
  lookup = fn;
}
export function resourceFor(key: string): ResourceConfig | undefined {
  return lookup(key);
}
