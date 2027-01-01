import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compile, compileToCsn, toCsn, parse } from '../../src/simple-cdl/compiler.ts';
import { comparable, differences } from './comparison.ts';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8')).cases as { name: string; text: string; docComments: boolean; expected: unknown }[];
for (const fixture of cases) test(`cross-feature ${fixture.name}`, () => {
  const actual = compileToCsn([{ filename: 'case.cds', text: fixture.text }], { docComments: fixture.docComments });
  assert.deepEqual(differences(comparable(fixture.expected), comparable(actual)), []);
});
test('modulo is supported despite the documented SAP 7.1.1 discrepancy', () => {
  const csn = compileToCsn([{ filename: 'modulo.cds', text: 'entity E { a: Integer; remainder: Integer = a % 3 stored; }' }]);
  assert.deepEqual(csn.definitions.E.elements, {
    a: { type: 'cds.Integer' }, remainder: { type: 'cds.Integer', '@Core.Computed': true, value: { stored: true, xpr: [{ ref: ['a'] }, '%', { val: 3 }] } },
  });
});
test('AST stays declared, model carries inference, emission does not mutate either', () => {
  const sources = [{ filename: 'input.cds', text: 'aspect Named { name: String; } entity E : Named { key id: Integer; }' }];
  const ast = parse(sources[0].text, sources[0].filename);
  assert.equal(ast.declarations[1].type?.elements?.length, 1);
  const model = compile(sources); const before = structuredClone(model.sources);
  const first = toCsn(model); first.definitions.E.kind = 'changed';
  assert.equal(toCsn(model).definitions.E.kind, 'entity');
  assert.deepEqual(model.sources, before);
  assert.deepEqual(compileToCsn(sources), compileToCsn(sources));
});
test('supplied cyclic imports terminate and references resolve independently of source order', () => {
  const a = { filename: '/a.cds', text: "using B from './b'; entity A { key id: Integer; b: Association to B; }" };
  const b = { filename: '/b.cds', text: "using A from './a'; entity B { key id: Integer; a: Association to A; }" };
  assert.deepEqual(compileToCsn([a, b]), compileToCsn([b, a]));
});
