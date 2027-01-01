import { isDeepStrictEqual } from 'node:util';

// Only the identity of the parser is irrelevant to conformance.
export const metadataAllowlist = ['meta.creator'] as const;
export function comparable(value: unknown): unknown {
  const result = structuredClone(value);
  if (result && typeof result === 'object' && 'meta' in result && result.meta && typeof result.meta === 'object') {
    delete (result.meta as Record<string, unknown>).creator;
  }
  return result;
}
export function differences(expected: unknown, actual: unknown, path = '$'): string[] {
  if (isDeepStrictEqual(expected, actual)) return [];
  if (!expected || !actual || typeof expected !== 'object' || typeof actual !== 'object' || Array.isArray(expected) !== Array.isArray(actual)) {
    return [`${path}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`];
  }
  const a = expected as Record<string, unknown>, b = actual as Record<string, unknown>;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(key => {
    if (!(key in a)) return [`${path}.${key}: unexpected property ${JSON.stringify(b[key])}`];
    if (!(key in b)) return [`${path}.${key}: missing property ${JSON.stringify(a[key])}`];
    return differences(a[key], b[key], `${path}.${key}`);
  });
}
export function diagnosticDifferences(expected: { code?: string; severity: string }[], actual: { code?: string; severity: string }[]): string[] {
  return differences(expected, actual.map(({ code, severity }) => ({ code, severity })));
}
