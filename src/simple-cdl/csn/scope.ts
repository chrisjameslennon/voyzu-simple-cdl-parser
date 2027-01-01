import { InvalidCsnImportError } from '../errors.ts';
import { validateCsn } from './validator.ts';
import type { CSN, Json } from './types.ts';
import { fail } from '../diagnostics.ts';

/** A dependency view for downstream emitters. The original CSN is never changed. */
export function entityScope(csn: CSN, roots?: readonly string[]): CSN {
  const span = { file: '<csn>', offset: 0, line: 1, column: 1 };
  validateCsn(csn);
  const included = new Set<string>();
  function include(name: string): void {
    if (included.has(name) || !csn.definitions[name]) return;
    included.add(name);
    walk(csn.definitions[name]);
  }
  function reference(value: Json): void {
    if (typeof value === 'string') include(value);
    else if (value && !Array.isArray(value) && typeof value === 'object' && Array.isArray(value.ref)) {
      const first = value.ref[0];
      if (typeof first === 'string') include(first);
      else if (first && typeof first === 'object' && !Array.isArray(first) && typeof first.id === 'string') include(first.id);
    }
  }
  function walk(value: Json): void {
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (key.startsWith('@') || key === 'doc') continue;
      if (key === 'includes' && Array.isArray(child)) child.forEach(reference);
      if (['type', 'target', 'targetAspect', 'from'].includes(key)) reference(child);
      if (child && typeof child === 'object') walk(child);
    }
  }
  const entities = roots ?? Object.keys(csn.definitions).filter(name => csn.definitions[name].kind === 'entity');
  for (const name of entities) {
    if (csn.definitions[name]?.kind !== 'entity') fail(InvalidCsnImportError, `Expected entity ${name}`, span);
    include(name);
  }
  return { ...csn, definitions: Object.fromEntries(Object.entries(csn.definitions).filter(([name]) => included.has(name))) };
}
