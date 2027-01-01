import type { Expression } from '../ast/nodes.ts';
import type { CsnNode, Json } from './types.ts';

export function expressionCsn(expression: Expression): CsnNode {
  if (expression.kind === 'reference') return { ref: expression.path };
  if (expression.kind === 'symbol') return { '#': expression.name };
  if (expression.kind === 'literal') {
    if (expression.raw && /e/i.test(expression.raw) && String(expression.value) !== expression.raw.toLowerCase()) return { val: expression.raw, literal: 'number' };
    return { val: expression.value };
  }
  const parts = expression.parts.map(p => typeof p === 'string' ? p : expressionCsn(p));
  for (let i = 1; i < parts.length; i++) {
    if (parts[i] && typeof parts[i] === 'object' && !Array.isArray(parts[i]) && (parts[i] as CsnNode).val === null &&
      (parts[i - 1] === 'is' || parts[i - 1] === 'not' && parts[i - 2] === 'is')) parts[i] = 'null';
  }
  return { xpr: lowerTernary(parts) };
}
function lowerTernary(parts: Json[]): Json[] {
  const question = parts.indexOf('?');
  if (question < 0) return parts;
  let depth = 0, colon = -1;
  for (let i = question + 1; i < parts.length; i++) {
    if (parts[i] === '?') depth++;
    if (parts[i] === ':') { if (depth === 0) { colon = i; break; } depth--; }
  }
  return ['case', 'when', ...parts.slice(0, question), 'then', ...lowerTernary(parts.slice(question + 1, colon)), 'else', ...lowerTernary(parts.slice(colon + 1)), 'end'];
}
