import { InvalidDefinitionError, UnsupportedFeatureError, DuplicateDefinitionError } from '../errors.ts';
import type { Declaration, Expression, SourceFileAst, TypeExpression } from '../ast/nodes.ts';
import { fail } from '../diagnostics.ts';
import { validateExpression } from '../parser/expressionParser.ts';

export function validateSources(sources: SourceFileAst[]): void {
  function type(type: TypeExpression | undefined, owner: Declaration) {
    if (!type) return;
    if (type.facets?.some(f => !Number.isSafeInteger(f) || f < 0)) fail(InvalidDefinitionError, 'Type facets must be nonnegative integers', owner.span);
    if (type.facets && type.facets.length > (type.name === 'Decimal' || type.name === 'cds.Decimal' ? 2 : 1)) fail(InvalidDefinitionError, 'Too many type facets', owner.span);
    if (type.relationship === 'Association' && type.many) fail(UnsupportedFeatureError, 'Only to-one associations are supported', owner.span);
    if (type.on) validateExpression(type.on, owner.span);
    const symbols = new Set<string>();
    for (const symbol of type.enum ?? []) {
      if (symbols.has(symbol.name)) fail(DuplicateDefinitionError, `Duplicate enum symbol ${symbol.name}`, symbol.span);
      symbols.add(symbol.name);
    }
    for (const member of [...type.elements ?? [], ...type.targetElements ?? []]) declaration(member);
    if (type.items) typeCheckItems(type.items, owner);
  }
  function typeCheckItems(items: TypeExpression, owner: Declaration) { type(items, owner); }
  function declaration(d: Declaration) {
    type(d.type, d); type(d.returns, d);
    if (d.value) validateExpression(d.value, d.span);
    for (const child of [...d.declarations ?? [], ...d.parameters ?? []]) declaration(child);
  }
  for (const source of sources) for (const d of source.declarations) declaration(d);
}

export function expressionReferences(expression: Expression): string[][] {
  if (expression.kind === 'reference') return [expression.path];
  if (expression.kind === 'expression') return expression.parts.flatMap(p => typeof p === 'string' ? [] : expressionReferences(p));
  return [];
}
