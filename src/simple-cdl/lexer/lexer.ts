import { CdlSyntaxError } from '../errors.ts';
import { Lexer } from 'chevrotain';
import { tokens } from './tokens.ts';
import { fail } from '../diagnostics.ts';

const lexer = new Lexer(tokens);
export function tokenize(source: string, filename: string) {
  const result = lexer.tokenize(source);
  const error = result.errors[0];
  if (error) fail(CdlSyntaxError, error.message, { file: filename, offset: error.offset, line: error.line ?? 1, column: error.column ?? 1 });
  return result.tokens;
}
