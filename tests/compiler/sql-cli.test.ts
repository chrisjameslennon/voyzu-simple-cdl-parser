import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { compileArtifacts, compileToCsn } from '../../src/simple-cdl/compiler.ts';

const cli = path.resolve('src/simple-cdl/cli.ts');
function workspace(run: (directory: string) => void) {
  const directory = mkdtempSync(path.join(tmpdir(), 'voyzu-sql-'));
  try { run(directory); } finally { rmSync(directory, { recursive: true, force: true }); }
}
test('combined compiler generates SQL by default and --nosql-equivalent skips SQL backend', () => {
  const sources = [{ filename: 'model.cds', text: 'entity E { key id: Integer; }' }];
  assert.deepEqual(compileArtifacts(sources).sql, ['CREATE TABLE E (\n  id INTEGER NOT NULL,\n  PRIMARY KEY(id)\n);']);
  assert.equal(compileArtifacts(sources, { noSql: true }).sql, undefined);
  const unsupportedSql = [{ filename: 'model.cds', text: 'entity E { value: Vector; }' }];
  assert.doesNotThrow(() => compileArtifacts(unsupportedSql, { noSql: true }));
});
test('CLI writes .sql by default for CDL and standalone CSN, leaving CSN on stdout', () => workspace(directory => {
  const file = path.join(directory, 'model.cds');
  const text = 'entity E { key id: Integer; }';
  writeFileSync(file, text);
  const first = spawnSync(process.execPath, [cli, file], { encoding: 'utf8' });
  assert.equal(first.status, 0, first.stderr);
  const csn = JSON.parse(first.stdout);
  assert.ok(csn.definitions.E);
  const expected = 'CREATE TABLE E (\n  id INTEGER NOT NULL,\n  PRIMARY KEY(id)\n);\n';
  assert.equal(readFileSync(path.join(directory, '.generated', 'model', 'model.sql'), 'utf8'), expected);
  const input = path.join(directory, 'direct.csn'); writeFileSync(input, JSON.stringify(csn));
  const second = spawnSync(process.execPath, [cli, input], { encoding: 'utf8' });
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(JSON.parse(second.stdout), csn);
  assert.equal(readFileSync(path.join(directory, '.generated', 'direct', 'direct.sql'), 'utf8'), expected);
}));
test('CLI --nosql preserves existing SQL and never creates absent SQL', () => workspace(directory => {
  const file = path.join(directory, 'model.cds'); writeFileSync(file, 'entity E { key id: Integer; }');
  const output = path.join(directory, '.generated', 'model', 'model.sql');
  let result = spawnSync(process.execPath, [cli, '--nosql', file], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); assert.equal(existsSync(output), false);
  writeFileSync(output, 'existing');
  result = spawnSync(process.execPath, [cli, '--nosql', file], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); assert.equal(readFileSync(output, 'utf8'), 'existing');
}));
test('CLI writes empty SQL for type-only models and preserves output on SQL failure', () => workspace(directory => {
  const file = path.join(directory, 'model.cds'); writeFileSync(file, 'type T: String;');
  const output = path.join(directory, '.generated', 'model', 'model.sql');
  let result = spawnSync(process.execPath, [cli, file], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); assert.equal(readFileSync(output, 'utf8'), '');
  writeFileSync(file, 'entity E { value: Vector; }'); writeFileSync(output, 'previous');
  result = spawnSync(process.execPath, [cli, file], { encoding: 'utf8' });
  assert.equal(result.status, 1); assert.equal(result.stdout, ''); assert.match(result.stderr, /sql-unsupported-type/);
  assert.equal(readFileSync(output, 'utf8'), 'previous');
}));
