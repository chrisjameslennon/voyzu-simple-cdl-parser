import * as Errors from './errors.ts';
export { CompilationError } from './errors.ts';
export interface Span { file: string; offset: number; line: number; column: number }
export interface Diagnostic {
  severity: 'error' | 'warning';
  message: string;
  span: Span;
  related?: Span[];
  /** Legacy warning identifier only; errors are classified by class. */
  code?: string;
}
export type ErrorClass = new (message: string, span?: Span, related?: Span[]) => Errors.CompilationError;
export function fail(ErrorType: ErrorClass, message: string, span: Span, related?: Span[]): never {
  throw new ErrorType(message, span, related);
}
