import type { SourceFileAst, Declaration } from '../ast/nodes.ts';
import type { Diagnostic } from '../diagnostics.ts';
import type { CsnDefinition } from '../csn/types.ts';

// Declared syntax is retained independently of inferred, CSN-compatible properties.
export interface ResolvedDefinition { name: string; declaration: Declaration; effective: CsnDefinition; generated: boolean }
export interface Model {
  sources: SourceFileAst[];
  namespace?: string;
  definitions: Map<string, ResolvedDefinition>;
  diagnostics: Diagnostic[];
}
