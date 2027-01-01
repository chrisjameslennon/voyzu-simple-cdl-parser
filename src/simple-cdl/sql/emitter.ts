import { entityScope } from '../csn/scope.ts';
import type { CSN } from '../csn/types.ts';
import type { SqlOptions, SqlResult, Relation } from './types.ts';
import { validateCsn, sqlError } from './validator.ts';
import { transform } from './transform.ts';
import { renderTable, renderView, renderForeignKeys } from './postgres.ts';

export function toSql(csn: CSN, options: SqlOptions = {}): SqlResult {
  csn = entityScope(csn);
  if (options.integrity !== undefined && !['runtime', 'database'].includes(options.integrity)) sqlError('Integrity must be runtime or database', '$.options.integrity');
  if (options.sapCompatibility !== undefined && typeof options.sapCompatibility !== 'boolean') sqlError('sapCompatibility must be boolean', '$.options.sapCompatibility');
  validateCsn(csn);
  const model = transform(csn, options);
  const selected = new Set(options.entities ?? [...model.relations.keys()]);
  function children(name: string): void {
    for (const value of Object.values(csn.definitions[name]?.elements ?? {})) {
      if (value && typeof value === 'object' && !Array.isArray(value) && value.targetAspect && typeof value.target === 'string' && !selected.has(value.target)) {
        selected.add(value.target); children(value.target);
      }
    }
  }
  [...selected].forEach(children);
  const outputRelations = [...model.relations.values()].filter(relation=>selected.has(relation.sourceName));
  const statements: string[] = [];
  const visiting = new Set<string>(), emitted = new Set<string>();
  for (const relation of outputRelations) if (!relation.projection) {
    statements.push(renderTable(relation, options.sapCompatibility)); emitted.add(relation.sourceName);
  }
  function emit(relation: Relation): void {
    if (!selected.has(relation.sourceName) || emitted.has(relation.sourceName)) return;
    if (visiting.has(relation.sourceName)) sqlError('Cyclic projection dependency', relation.sourceName);
    visiting.add(relation.sourceName);
    const source = model.relations.get(relation.projection!.source)!;
    emit(source); statements.push(renderView(relation, source, model.relations, options.sapCompatibility));
    visiting.delete(relation.sourceName); emitted.add(relation.sourceName);
  }
  for (const relation of outputRelations) emit(relation);
  for (const relation of outputRelations) statements.push(...renderForeignKeys(relation, options.sapCompatibility));
  return { statements, diagnostics: [] };
}
