import type { CsnNode } from '../csn/types.ts';
import type { Diagnostic } from '../diagnostics.ts';

export interface SqlOptions {
  /** Emit only these entities and their generated composition children. */
  entities?: readonly string[];
  /** Match SAP PostgreSQL plain SQL naming and constraint policy. Default false. */
  sapCompatibility?: boolean;
  integrity?: 'runtime' | 'database';
}
export interface SqlResult { statements: string[]; diagnostics: Diagnostic[] }
export interface Column {
  name: string;
  path: string[];
  type: CsnNode;
  key: boolean;
  notNull: boolean;
  identity?: boolean;
  default?: CsnNode;
  value?: CsnNode;
}
export interface ForeignKey {
  name: string; columns: string[]; target: string; targetColumns: string[]; cascade: boolean;
}
export interface UniqueConstraint { name: string; columns: string[] }
export interface Relation {
  sourceName: string;
  name: string;
  columns: Column[];
  foreignKeys: ForeignKey[];
  unique: UniqueConstraint[];
  projection?: {
    source: string; alias: string;
    columns: { source: string; name: string; expression?: CsnNode }[];
    joins: { source: string; alias: string; pairs: { left: string[]; right: string[] }[] }[];
  };
}
export interface RelationalModel { relations: Map<string, Relation> }
