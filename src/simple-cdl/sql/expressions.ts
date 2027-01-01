import type { CsnNode, Json } from '../csn/types.ts';
import { identifier } from './identifiers.ts';
import { node, reference, sqlError } from './validator.ts';

const operators = new Set(['+','-','*','/','%','||','<','>','<=','>=','=','<>','and','or','not','is','null','like','between','case','when','then','else','end']);
export function literal(value: Json, path: string, numeric = false): string {
  if (value === null) return 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number' || numeric) {
    const text = String(value);
    if (!/^[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(text)) sqlError('Invalid numeric literal', path);
    return text.toUpperCase();
  }
  if (typeof value !== 'string' || value.includes('\0')) sqlError('Expected a scalar SQL literal without NUL', path);
  return "'" + value.replaceAll("'", "''") + "'";
}
export function expression(value: CsnNode, path: string, resolveRef: (parts: string[]) => string = parts => parts.map(identifier).join('.')): string {
  if (Object.hasOwn(value, 'val')) return literal(value.val, path, value.literal === 'number');
  if (value.func === 'current_timestamp' && (value.args === undefined || Array.isArray(value.args) && value.args.length === 0)) return 'current_timestamp';
  if (value.ref) return resolveRef(reference(value, path));
  if (Array.isArray(value.xpr)) {
    return value.xpr.map(part => {
      if (typeof part === 'string') {
        if (part === '==') return 'IS NOT DISTINCT FROM';
        if (part === '!=') return 'IS DISTINCT FROM';
        if (!operators.has(part.toLowerCase())) sqlError(`Unsupported operator ${part}`, path);
        return part.toUpperCase();
      }
      const child = node(part);
      const rendered = expression(child, path, resolveRef);
      return child.xpr ? `(${rendered})` : rendered;
    }).join(' ');
  }
  sqlError('Expected literal, reference or xpr', path);
}
