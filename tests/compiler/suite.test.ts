import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { generateReference, referenceFile, csnOptions, sqlOptions } from './sap-reference.ts';
import ts from 'typescript';
import { compileToCsn, loadSources, toSql, toTypeScript, toTypeBox, toFlow, artifactsFromCsn, CompilationError } from '../../src/simple-cdl/compiler.ts';
import { validateCsn } from '../../src/simple-cdl/csn/validator.ts';
import { SqlGenerationError, FlowGenerationError } from '../../src/simple-cdl/errors.ts';
import { comparable, differences } from './comparison.ts';

const live = process.env.SIMPLE_CDL_SAP_LIVE === '1';
const root = path.resolve(import.meta.dirname, '..');
type Fixture = { file: string; outcome: string; errorType?: string; errorStage?: 'transport'; normalSqlError?: string };
const manifest = JSON.parse(readFileSync(path.join(import.meta.dirname, 'fixtures.json'), 'utf8')) as { fixtures: Fixture[] };

const baseline = JSON.parse(readFileSync(referenceFile, 'utf8')) as { sapVersion: string; csnOptions: unknown; sqlOptions: unknown; fixtures: Record<string, { csn: unknown; sql: string[] }> };
assert.deepEqual(baseline.csnOptions, csnOptions);
assert.deepEqual(baseline.sqlOptions, sqlOptions);
assert.deepEqual(Object.keys(baseline.fixtures).sort(), manifest.fixtures.filter(f => f.outcome === 'supported').map(f => f.file).sort());

const options: ts.CompilerOptions = {
  strict: true, noEmit: true, target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext,
  skipLibCheck: true, types: [], verbatimModuleSyntax: true,
  moduleDetection: ts.ModuleDetectionKind.Force,
};
// Collect generated modules during fixture tests and type-check them together.
// All modules live in the same virtual directory, so dependency resolution is
// identical. Deduplicate identical source text while retaining every origin.
interface GeneratedModule { source: string; origins: string[] }
const generated = new Map<string, GeneratedModule>();
function queueTypeScript(source: string, origin: string): void {
  const existing = generated.get(source);
  if (existing) existing.origins.push(origin);
  else generated.set(source, {source, origins:[origin]});
}

function checkGeneratedModules(): void {
  assert.ok(generated.size > 0, 'No generated modules were collected');
  const host = ts.createCompilerHost(options);
  const canonical = (file: string) => host.getCanonicalFileName(file.replaceAll('\\','/'));
  const modules = new Map<string, GeneratedModule>();
  const filenames = [...generated.values()].map((entry, index) => {
    const filename = path.join(root,'compiler','__generated__'+index+'.ts').replaceAll('\\','/');
    modules.set(canonical(filename),entry);
    return filename;
  });
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  const getSourceFile = host.getSourceFile.bind(host);
  host.fileExists = file => modules.has(canonical(file)) || fileExists(file);
  host.readFile = file => modules.get(canonical(file))?.source ?? readFile(file);
  host.getSourceFile = (file, version, onError, fresh) => {
    const entry = modules.get(canonical(file));
    return entry ? ts.createSourceFile(file,entry.source,version,true,ts.ScriptKind.TS)
      : getSourceFile(file,version,onError,fresh);
  };

  // One program shares standard libraries, TypeBox declarations, resolution
  // caches and the checker. Each generated file remains an independent module.
  const program = ts.createProgram(filenames,options,host);
  const errors = ts.getPreEmitDiagnostics(program).filter(d => d.category === ts.DiagnosticCategory.Error);
  if (errors.length) {
    const origins = new Set<string>();
    for (const error of errors) {
      if (error.file) for (const origin of modules.get(canonical(error.file.fileName))?.origins ?? []) origins.add(origin);
    }
    const formatted = ts.formatDiagnosticsWithColorAndContext(errors,{
      getCurrentDirectory: () => root, getCanonicalFileName: canonical, getNewLine: () => '\n',
    });
    assert.fail('Generated module type-check failed.\nAffected fixtures/artifacts:\n' +
      [...origins].join('\n') + '\n' + formatted);
  }
}
function stage<T>(name: string, run: () => T): T {
  try { return run(); } catch (error) {
    throw new Error(name + ': ' + (error instanceof Error ? error.message : String(error)), { cause: error });
  }
}
function checkStatements(statements: string[]): void {
  assert.ok(Array.isArray(statements));
  for (const statement of statements) {
    assert.equal(typeof statement, 'string');
    assert.ok(statement.trim().length > 0, 'Empty SQL statement');
    assert.ok(statement.trimEnd().endsWith(';'), 'SQL statement missing terminator');
  }
}
// A fixture cannot silently disappear from the manifest or be run twice.
const discovered = readdirSync(root, {recursive:true, encoding:'utf8'}).filter(f => f.endsWith('.cds') && !f.split(path.sep).includes('.generated')).map(f => f.split(path.sep).join('/')).sort();
assert.deepEqual(manifest.fixtures.map(f => f.file).sort(), discovered, 'CDL manifest must cover each physical fixture exactly once');

for (const fixture of manifest.fixtures) test(fixture.file, async () => {
  // Let the test reporter flush progress between fixture checks.
  await setImmediate();
  const filename = path.join(root, fixture.file);
  const compile = () => compileToCsn(loadSources(filename));
  if (fixture.outcome !== 'supported') {
    stage('expected rejection', () => {
      assert.ok(fixture.errorType, 'Expected error class is required');
      assert.throws(() => {
        const csn = compile();
        validateCsn(csn);
        // Transport conflicts are valid CDL/CSN but invalid output contracts.
        if (fixture.errorStage === 'transport') artifactsFromCsn(csn, {noSql:true, noFlow:true});
      }, (error: unknown) => {
        assert.ok(error instanceof CompilationError, 'Expected a domain error, not a programming exception');
        assert.equal(error.name, fixture.errorType);
        assert.ok(error.message.trim());
        return true;
      });
    });
    return;
  }
  const csn = stage('generate Voyzu CSN', compile);
  stage('validate Voyzu CSN', () => validateCsn(csn));
  const saved = baseline.fixtures[fixture.file];
  const reference = live ? stage('generate SAP reference', () => generateReference(fixture.file)) : saved;
  if (live) stage('compare regenerated SAP reference to baseline', () => {
    assert.deepEqual(differences(comparable(saved.csn), comparable(reference.csn)), []);
    assert.deepEqual(reference.sql, saved.sql);
  });
  const sapCsn = reference.csn;
  stage('compare CSN', () => assert.deepEqual(differences(comparable(sapCsn), comparable(csn)), []));
  const before = structuredClone(csn);
  const compatible = stage('generate compatibility SQL', () => toSql(csn, {sapCompatibility:true, integrity:'database'}).statements);
  const sapSql = reference.sql;
  stage('normal SQL sanity', () => {
    if (fixture.normalSqlError) {
      assert.throws(() => toSql(csn, {integrity:'database'}), error => {
        assert.ok(error instanceof SqlGenerationError);
        assert.ok(error.message.includes(fixture.normalSqlError!));
        return true;
      });
    } else checkStatements(toSql(csn, {integrity:'database'}).statements);
  });
  stage('compare SQL', () => assert.deepEqual(compatible, sapSql));
  const typescript = stage('generate TypeScript', () => toTypeScript(csn));
  queueTypeScript(typescript, fixture.file + ' / typescript');
  const typebox = stage('generate TypeBox', () => toTypeBox(csn));
  queueTypeScript(typebox, fixture.file + ' / typebox');
  if (fixture.normalSqlError) stage('normal Flow rejection', () => {
    assert.throws(() => toFlow(csn, {sql:{integrity:'database'}}), error => {
      assert.ok(error instanceof FlowGenerationError);
      assert.ok(error.message.includes(fixture.normalSqlError!));
      return true;
    });
  });
  const flow = stage('generate Flow', () => toFlow(csn, {sql:{integrity:'database', sapCompatibility: !!fixture.normalSqlError}}));
  const output = stage('generate transport contracts', () => artifactsFromCsn(csn, {noSql:true, noFlow:true}));
  stage('Full and transport contract sanity', () => {
    if (output.hasEntities) {
      for (const key of ['typescript','typebox','typescriptRead','typeboxRead'] as const) assert.equal(typeof output[key], 'string', key);
    }
    for (const key of ['typescript','typebox','typescriptRead','typeboxRead','typescriptCreate','typeboxCreate','typescriptUpdate','typeboxUpdate'] as const) {
      const code = output[key];
      if (code !== undefined) queueTypeScript(code, fixture.file + ' / artifactsFromCsn.' + key);
    }
  });
  stage('Flow sanity', () => {
    assert.ok(flow, 'Missing Flow output');
    const ids = new Set(flow.nodes.map(node => node.id));
    assert.equal(ids.size, flow.nodes.length, 'Duplicate Flow node IDs');
    assert.deepEqual([...ids].sort(), Object.keys(csn.definitions).filter(name => csn.definitions[name].kind === 'entity').sort());
    for (const node of flow.nodes) {
      assert.equal(node.type, 'entity');
      assert.ok(node.data.markdown.trim(), 'Missing entity markdown: ' + node.id);
      for (const key of ['sql','typescript','typebox','relationshipsMarkdown'] as const) assert.equal(typeof node.data[key], 'string', node.id + '.' + key);
    }
    const edgeIds = new Set(flow.edges.map(edge => edge.id));
    assert.equal(edgeIds.size, flow.edges.length, 'Duplicate Flow edge IDs');
    for (const edge of flow.edges) {
      assert.ok(ids.has(edge.source), 'Unknown Flow source: ' + edge.source);
      assert.ok(ids.has(edge.target), 'Unknown Flow target: ' + edge.target);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(flow)), flow, 'Flow must be JSON serializable');
  });
  stage('immutability', () => assert.deepEqual(csn, before));
});

// Top-level tests in this file run serially; all fixture modules are collected
// before this final semantic validation. No generated source is executed.
test('generated TypeScript and TypeBox semantic checks (batched)', checkGeneratedModules);
