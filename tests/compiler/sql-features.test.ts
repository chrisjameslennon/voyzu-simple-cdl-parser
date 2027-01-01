import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toSql } from '../../src/simple-cdl/sql/emitter.ts';
import { compileToCsn, CompilationError } from '../../src/simple-cdl/compiler.ts';
import type { CSN } from '../../src/simple-cdl/csn/types.ts';
import type { SqlOptions } from '../../src/simple-cdl/sql/types.ts';

const cases = JSON.parse(readFileSync(new URL('./sql-cases.json', import.meta.url), 'utf8')).cases as { name: string; text: string; csn: CSN; options: SqlOptions; expected: string[] }[];
for (const fixture of cases) test(`SQL feature ${fixture.name}`, () => {
  assert.deepEqual(toSql(fixture.csn, fixture.options).statements, fixture.expected);
  assert.deepEqual(toSql(compileToCsn([{ filename: 'input.cds', text: fixture.text }]), fixture.options).statements, fixture.expected);
});

function model(definitions: CSN['definitions']): CSN {
  return { definitions, $version: '2.0', meta: { creator: 'test', compilerCsnFlavor: 'inferred' } };
}
for (const [code, csn] of [
  ['sql-csn-version', { ...model({}), $version: '3.0' }],
  ['sql-type-cycle', model({ A: { kind: 'type', type: 'B' }, B: { kind: 'type', type: 'A' } })],
  ['sql-unresolved-reference', model({ E: { kind: 'entity', elements: { x: { type: 'Missing' } } } })],
  ['sql-name-collision', model({ E: { kind: 'entity', elements: { a_b: { type: 'cds.Integer' }, a: { elements: { b: { type: 'cds.Integer' } } } } } })],
  ['sql-name-collision', model({ 'N.E': { kind: 'entity', elements: { id: { type: 'cds.Integer' } } }, N_E: { kind: 'entity', elements: { id: { type: 'cds.Integer' } } } })],
  ['sql-missing-keys', model({ E: { kind: 'entity', elements: { id: { type: 'cds.Integer' }, t: { type: 'cds.Association', target: 'E', keys: [] } } } })],
] as const) test(`SQL diagnostic ${code}`, () => {
  assert.throws(() => toSql(csn), (e: unknown) => { assert.ok(e instanceof CompilationError); assert.equal(e.diagnostics[0].code, code); return true; });
});
test('SQL is deterministic and ignores persistence passthrough annotations', () => {
  const csn = model({ E: { kind: 'entity', '@sql.prepend': 'DROP TABLE X;', '@cds.persistence.skip': true, elements: { id: { key: true, type: 'cds.Integer' } } } });
  const before = structuredClone(csn);
  const first = toSql(csn);
  assert.deepEqual(toSql(csn), first); assert.deepEqual(csn, before);
  assert.deepEqual(first.statements, ['CREATE TABLE E (\n  id INTEGER NOT NULL,\n  PRIMARY KEY(id)\n);']);
});
test('SQL supports modulo independently of the SAP CDL parser limitation', () => {
  const csn = compileToCsn([{ filename: 'modulo.cds', text: 'entity E { a: Integer; b: Integer = a % 3 stored; }' }]);
  assert.deepEqual(toSql(csn).statements, ['CREATE TABLE E (\n  a INTEGER,\n  b INTEGER GENERATED ALWAYS AS (a % 3) STORED\n);']);
});
test('SQL rejects generated columns referencing another calculation', () => {
  const csn = compileToCsn([{ filename: 'generated.cds', text: 'entity E { a: Integer; b: Integer = a + 1 stored; c: Integer = b + 1 stored; }' }]);
  assert.throws(() => toSql(csn), (e: unknown) => { assert.ok(e instanceof CompilationError); assert.equal(e.diagnostics[0].code, 'sql-invalid-generated-reference'); return true; });
});
test('view cycles produce a SQL diagnostic', () => {
  const csn = model({
    A: { kind: 'entity', elements: { id: { type: 'cds.Integer' } }, projection: { from: { ref: ['B'] } } },
    B: { kind: 'entity', elements: { id: { type: 'cds.Integer' } }, projection: { from: { ref: ['A'] } } },
  });
  assert.throws(() => toSql(csn), (e: unknown) => { assert.ok(e instanceof CompilationError); assert.equal(e.diagnostics[0].code, 'sql-view-cycle'); return true; });
});
