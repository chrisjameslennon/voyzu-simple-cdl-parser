import { isDeepStrictEqual } from 'node:util';
import { DuplicateDefinitionError } from '../errors.ts';
import { validateCsn } from './validator.ts';
import type { InferredCSN, Json } from './types.ts';

export interface CsnMergeInput {
  /** Identifies the application or source model in conflict diagnostics. */
  name: string;
  csn: unknown;
}

// Source locations may differ when the same definition is imported by two models.
// Annotations, documentation and array order remain part of definition equality.
function semantic(value: Json): Json {
  if (Array.isArray(value)) return value.map(semantic);
  if (value && typeof value === 'object') return Object.fromEntries(
    Object.entries(value).filter(([key]) => key !== '$location').map(([key, child]) => [key, semantic(child)]),
  );
  return value;
}

/** Merge resolved CSN without renaming definitions or recompiling CDL. */
export function mergeCsn(inputs: readonly CsnMergeInput[]): InferredCSN {
  const definitions: InferredCSN['definitions'] = Object.create(null);
  const owners = new Map<string, string>();
  const sources: Record<string, unknown>[] = [];
  for (const input of inputs) {
    validateCsn(input.csn);
    const csn = input.csn;
    // Preserve each input's metadata and namespace without imposing a namespace
    // on the combined model: definition names are already fully qualified.
    const { definitions: members, ...metadata } = csn;
    sources.push({ name: input.name, ...structuredClone(metadata) });
    for (const [name, definition] of Object.entries(members)) {
      if (Object.hasOwn(definitions, name)) {
        if (!isDeepStrictEqual(semantic(definitions[name]), semantic(definition))) {
          throw new DuplicateDefinitionError(`Conflicting definition "${name}" in "${owners.get(name)}" and "${input.name}".`);
        }
      } else {
        definitions[name] = structuredClone(definition);
        owners.set(name, input.name);
      }
    }
  }
  const result = {
    definitions,
    meta: { creator: 'Voyzu Simple CDL', compilerCsnFlavor: 'inferred', sources },
    $version: '2.0',
  };
  validateCsn(result);
  return result;
}
