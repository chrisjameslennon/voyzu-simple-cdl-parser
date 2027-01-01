import { InvalidCsnImportError, ImportError, InvalidDefinitionError } from './errors.ts';
import { readFileSync, writeFileSync, renameSync, rmSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { compile as resolveModel, artifactsFromModel, artifactsFromCsn, loadSources, toCsn, type SourceFile, type CSN, type SqlOptions, type ContractOptions, type FlowDocument } from './compiler.ts';
import { validateCsn } from './csn/validator.ts';

export interface CompileOptions {
  output?: 'memory' | 'disk';
  csnOnly?: boolean;
  sqlOnly?: boolean;
  tsOnly?: boolean;
  typeboxOnly?: boolean;
  flowOnly?: boolean;
  sql?: SqlOptions;
  contracts?: ContractOptions;
}
export interface Artifacts {
  csn?: CSN;
  sql?: string[];
  typescript?: string;
  typebox?: string;
  typescriptRead?: string;
  typeboxRead?: string;
  typescriptCreate?: string;
  typeboxCreate?: string;
  typescriptUpdate?: string;
  typeboxUpdate?: string;
  flow?: FlowDocument;
}
export interface CompileResult { files: Record<string, Artifacts>; merged?: Artifacts }
export interface CsnCompileResult { files: Record<string, CSN>; merged?: CSN }

const families = ['csn', 'sql', 'ts', 'typebox', 'flow'] as const;
type Family = typeof families[number];
const outputs: [keyof Artifacts, string, Family][] = [
  ['csn', 'csn.json', 'csn'], ['sql', 'sql', 'sql'], ['flow', 'flow.json', 'flow'],
  ['typescript', 'ts', 'ts'], ['typebox', 'typebox.ts', 'typebox'],
  ['typescriptRead', 'read.ts', 'ts'], ['typeboxRead', 'read.typebox.ts', 'typebox'],
  ['typescriptCreate', 'create.ts', 'ts'], ['typeboxCreate', 'create.typebox.ts', 'typebox'],
  ['typescriptUpdate', 'update.ts', 'ts'], ['typeboxUpdate', 'update.typebox.ts', 'typebox'],
];
function selected(options: CompileOptions): Set<Family> {
  if (options.output !== undefined && options.output !== 'memory' && options.output !== 'disk')
    throw new InvalidDefinitionError('Expected output to be memory or disk.');
  const flags = families.filter(f => options[(f+'Only') as keyof CompileOptions] === true);
  if (flags.length > 1) throw new InvalidDefinitionError('Output-only options are mutually exclusive.');
  return new Set(flags.length ? flags : families);
}
function inputs(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name)).flatMap(entry => {
    if (entry.isSymbolicLink() || entry.name.startsWith('.') || entry.name === 'node_modules') return [];
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? inputs(file) : entry.name.endsWith('.cds') ? [file] : [];
  });
}
const identity = (file: string) => path.relative(process.cwd(), file).replaceAll('\\', '/');
const stem = (file: string) => file.replace(/(?:\.csn\.json|\.csn|\.cds)$/, '');
function readCsn(file: string): CSN {
  let raw: string;
  try { raw = readFileSync(file, 'utf8'); } catch (error) {
    if (error instanceof Error && 'code' in error) throw new ImportError('Cannot read CSN source: ' + file);
    throw error;
  }
  let csn: unknown;
  try { csn = JSON.parse(raw); } catch (error) {
    if (error instanceof SyntaxError) throw new InvalidCsnImportError(file + ': ' + error.message);
    throw error;
  }
  validateCsn(csn);
  return csn;
}
function serialize(key: keyof Artifacts, value: NonNullable<Artifacts[keyof Artifacts]>): string {
  if (key === 'csn' || key === 'flow') return JSON.stringify(value, null, 2) + '\n';
  if (Array.isArray(value)) return value.join('\n\n') + '\n';
  return String(value);
}
function writeBundle(root: string, relative: string, result: Artifacts, selection: Set<Family>): void {
  const directory = path.join(root, '.generated', relative);
  const name = path.basename(relative);
  for (const [key, extension, family] of outputs) {
    if (!selection.has(family)) continue;
    const file = path.join(directory, name + '.' + extension);
    const value = result[key];
    if (value === undefined) { rmSync(file, {force:true}); continue; }
    const content = serialize(key, value);
    mkdirSync(directory, {recursive:true});
    if (existsSync(file) && readFileSync(file,'utf8') === content) continue;
    const temporary = file + '.' + randomUUID() + '.tmp';
    try { writeFileSync(temporary,content,{flag:'wx'}); renameSync(temporary,file); }
    finally { rmSync(temporary,{force:true}); }
  }
}
export function compile(input: string, options: CompileOptions = {}): CompileResult {
  const selection = selected(options);
  input = path.resolve(input);
  let folder: boolean;
  try { folder = statSync(input).isDirectory(); } catch (error) {
    if (error instanceof Error && 'code' in error) throw new ImportError('Cannot access source: ' + input);
    throw error;
  }
  if (!folder && !/\.(cds|csn|csn\.json)$/.test(input)) throw new ImportError('Expected a CDL or CSN file or a model folder.');
  const root = folder ? input : path.dirname(input);
  const files = folder ? inputs(input) : [input];
  if (!files.length) throw new ImportError('No CDL files found in ' + input);
  const key = (file: string) => path.relative(root,file).replaceAll('\\','/');
  if (folder && files.some(file => stem(key(file)).toLowerCase() === 'merged'))
    throw new ImportError('Source output collides with the reserved merged output directory.');
  const generation = {
    noSql: !selection.has('sql'), noTs: !selection.has('ts'),
    noTypebox: !selection.has('typebox'), noFlow: !selection.has('flow'),
    sql: options.sql, contracts: options.contracts
  };
  function project(raw: ReturnType<typeof artifactsFromCsn>, requested: Set<Family> = selection): Artifacts {
    return Object.fromEntries(outputs.filter(([k,,f]) => requested.has(f) && raw[k] !== undefined).map(([k]) => [k,raw[k]]));
  }
  const result: CompileResult = {files:{}};
  if (!folder && !input.endsWith('.cds')) {
    const csn = readCsn(input);
    result.files[key(input)] = selection.size === 1 && selection.has('csn') ? {csn} : project(artifactsFromCsn(csn,generation));
  } else {
    const all = new Map<string,SourceFile>();
    for (const file of files) for (const source of loadSources(file)) {
      const filename = identity(source.filename);
      all.set(filename,{...source,filename});
    }
    const sources = [...all.values()];
    const model = resolveModel(sources);
    const csn = toCsn(model);
    const generate = (entryFiles: string[]): Artifacts =>
      selection.size === 1 && selection.has('csn') ? {csn} : project(artifactsFromModel(model,sources,{...generation,entryFiles}));
    for (const file of files) result.files[key(file)] = generate([identity(file)]);
    if (folder) {
      const mergedSelection = new Set<Family>([...selection].filter(f => f !== 'ts' && f !== 'typebox'));
      if (mergedSelection.size) {
        result.merged = mergedSelection.size === 1 && mergedSelection.has('csn') ? {csn}
          : project(artifactsFromModel(model,sources,{...generation,noTs:true,noTypebox:true,entryFiles:[...all.keys()]}),mergedSelection);
      }
    }
  }
  if (options.output === 'disk') {
    for (const [file,artifacts] of Object.entries(result.files)) writeBundle(root,stem(file),artifacts,selection);
    // Remove obsolete standalone merged contracts for selected families, even
    // when a contract-only compilation has no merged result. Leave unselected
    // families and single-file output directories untouched.
    if (folder) writeBundle(root,'merged',result.merged ?? {},selection);
  }
  return result;
}
export function compileToCsn(input: string, options: {output?: 'memory' | 'disk'} = {}): CsnCompileResult {
  const result = compile(input,{...options,csnOnly:true});
  return {files:Object.fromEntries(Object.entries(result.files).map(([key,value]) => [key,value.csn!])),
    ...(result.merged ? {merged:result.merged.csn!} : {})};
}
