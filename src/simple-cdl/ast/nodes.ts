import type { Span } from '../diagnostics.ts';

export interface SourceFile { filename: string; text: string }
export type AnnotationValue = string | number | boolean | null | AnnotationValue[] | { [key: string]: AnnotationValue };
export interface Literal { kind: 'literal'; value: string | number | boolean | null; raw?: string }
export type Expression = Literal | { kind: 'symbol'; name: string } | { kind: 'reference'; path: string[] }
  | { kind: 'expression'; parts: (Expression | string)[] };
export interface Annotation { name: string; value: AnnotationValue }
export interface TypeExpression {
  name?: string;
  elementPath?: string[];
  localTypeOf?: boolean;
  facets?: number[];
  elements?: Declaration[];
  items?: TypeExpression;
  relationship?: 'Association' | 'Composition';
  many?: boolean;
  target?: string;
  targetElements?: Declaration[];
  on?: Expression;
  enum?: Declaration[];
  default?: Expression;
  notNull?: boolean;
}
export interface Projection { source: string; columns?: string[]; excluding?: string[] }
export interface Declaration {
  kind: import('../csn/supported.ts').DefinitionKind | 'element' | 'enum' | 'extend' | 'annotate';
  name: string;
  span: Span;
  annotations: Annotation[];
  doc?: string;
  key?: boolean;
  virtual?: boolean;
  type?: TypeExpression;
  includes?: string[];
  declarations?: Declaration[];
  parameters?: Declaration[];
  returns?: TypeExpression;
  projection?: Projection;
  value?: Expression;
  stored?: boolean;
}
export interface ImportDeclaration { from: string; bindings: { name: string; alias: string }[]; span: Span }
export interface SourceFileAst {
  kind: 'source'; filename: string; namespace?: string; simpleCdl: boolean;
  imports: ImportDeclaration[]; declarations: Declaration[];
}
