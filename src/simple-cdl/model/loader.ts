import { ImportError } from '../errors.ts';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { parse } from '../ast/builder.ts';
import { fail } from '../diagnostics.ts';
import type { SourceFile, SourceFileAst } from '../ast/nodes.ts';

export function sourceIdentity(filename: string): string { return path.posix.normalize(filename.replaceAll('\\', '/')); }
export function importIdentity(filename: string, from: string): string {
  const target = from.endsWith('.cds') ? from : `${from}.cds`;
  return sourceIdentity(path.posix.join(path.posix.dirname(sourceIdentity(filename)), target));
}
export function assemble(sources: SourceFile[]): SourceFileAst[] {
  const parsed = new Map<string, SourceFileAst>();
  for (const source of sources) {
    const filename = sourceIdentity(source.filename);
    if (parsed.has(filename)) fail(ImportError, `Duplicate source ${filename}`, { file: filename, offset: 0, line: 1, column: 1 });
    parsed.set(filename, parse(source.text, filename));
  }
  for (const source of parsed.values()) for (const dependency of source.imports) {
    if (!parsed.has(importIdentity(source.filename, dependency.from))) fail(ImportError, `Missing imported source ${dependency.from}`, dependency.span);
  }
  return [...parsed.values()];
}
// Explicit Node adapter: the synchronous compiler itself never reads files.
export function loadSources(entry: string): SourceFile[] {
  const sources = new Map<string, SourceFile>();
  function visit(filename: string): void {
    filename = sourceIdentity(path.resolve(filename));
    if (sources.has(filename)) return;
    let text: string;
    try { text = readFileSync(filename, 'utf8'); } catch (error) {
      if (error instanceof Error && 'code' in error) fail(ImportError, `Cannot read source '${filename}': ${error.message}`, {file:filename,offset:0,line:1,column:1});
      throw error;
    }
    const source = { filename, text };
    sources.set(filename, source);
    for (const dependency of parse(source.text, filename).imports) {
      visit(importIdentity(filename, dependency.from));
    }
  }
  visit(entry); return [...sources.values()];
}
