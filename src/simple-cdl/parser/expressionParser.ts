import { CdlSyntaxError, UnsupportedFeatureError } from '../errors.ts';
import type { Expression } from '../ast/nodes.ts';
import { fail, type Span } from '../diagnostics.ts';

// Validate precedence and operand structure while retaining source grouping for
// CSN's flat xpr representation. Nested groups are independent expression nodes.
export function validateExpression(expression: Expression, span: Span): void {
  if (expression.kind !== 'expression') return;
  const parts = expression.parts;
  let index = 0;
  const peek = () => parts[index];
  const error = (message: string): never => fail(CdlSyntaxError, message, span);
  const take = (token: string) => { if (peek() !== token) error(`Expected ${token} in expression`); index++; };
  const precedence: Record<string, number> = { or: 1, and: 2, '=': 3, '==': 3, '!=': 3, '<>': 3, '<': 3, '>': 3, '<=': 3, '>=': 3, is: 3, like: 3, between: 3, not: 3, '||': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 };
  function operand(): void {
    const part = peek();
    if (typeof part === 'object') { index++; validateExpression(part, span); return; }
    if (part === '+' || part === '-') { index++; operand(); return; }
    if (part === 'exists' || part === 'not') fail(UnsupportedFeatureError, `Unsupported prefix operator ${part}`, span);
    if (part === 'case') {
      index++;
      if (peek() !== 'when') parse(0);
      let branches = 0;
      while (peek() === 'when') { index++; parse(0); take('then'); parse(0); branches++; }
      if (!branches) error('CASE requires a WHEN branch');
      if (peek() === 'else') { index++; parse(0); }
      take('end'); return;
    }
    error('Expected expression operand');
  }
  function parse(minimum: number): void {
    operand();
    while (typeof peek() === 'string') {
      const op = peek() as string;
      if (op === 'in' || op === 'exists') fail(UnsupportedFeatureError, `Unsupported operator ${op}`, span);
      if (op === '?' && minimum === 0) { index++; parse(0); take(':'); parse(0); continue; }
      const priority = precedence[op]; if (!priority || priority < minimum) break;
      index++;
      if (op === 'is') {
        if (peek() === 'not') index++;
        const value = peek(); if (typeof value !== 'object' || value.kind !== 'literal' || value.value !== null) error('IS requires NULL or NOT NULL');
        index++; continue;
      }
      let operation = op;
      if (op === 'not') { if (peek() !== 'like') fail(UnsupportedFeatureError, 'Only NOT LIKE is supported in this position', span); operation = 'like'; index++; }
      parse(priority + 1);
      if (operation === 'between') { take('and'); parse(priority + 1); }
    }
  }
  parse(0);
  if (index !== parts.length) error(`Unexpected token in expression: ${typeof peek() === 'string' ? peek() : 'operand'}`);
}
