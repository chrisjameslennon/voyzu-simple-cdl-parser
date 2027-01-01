import type { Span, Diagnostic } from './diagnostics.ts';

/** Common base; class identity is the public error classification. */
export class CompilationError extends Error {
  readonly diagnostics: Diagnostic[];
  readonly span?: Span;
  readonly related?: Span[];
  constructor(message: string, span?: Span, related?: Span[]) {
    super(message);
    this.name = new.target.name;
    this.span = span;
    this.related = related;
    this.diagnostics = [{ severity: 'error', message, span: span ?? { file: '<csn>', offset: 0, line: 1, column: 1 }, related }];
  }
}
export class CdlSyntaxError extends CompilationError {}
export class UnsupportedDefinitionError extends CompilationError {}
export class UnsupportedTypeError extends CompilationError {}
export class UnsupportedFeatureError extends CompilationError {}
export class UnresolvedReferenceError extends CompilationError {}
export class DuplicateDefinitionError extends CompilationError {}
export class CircularReferenceError extends CompilationError {}
export class InvalidDefinitionError extends CompilationError {}
export class ImportError extends CompilationError {}
export class InvalidCsnImportError extends CompilationError {}
export class SqlGenerationError extends CompilationError {}
export class TypeScriptGenerationError extends CompilationError {}
export class TypeBoxGenerationError extends CompilationError {}
export class FlowGenerationError extends CompilationError {}
