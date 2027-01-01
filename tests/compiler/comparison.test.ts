import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comparable, differences, diagnosticDifferences } from './comparison.ts';

test('comparison omits only meta.creator and leaves input untouched', () => {
  const value = { meta: { creator: 'SAP', compilerCsnFlavor: 'inferred' }, $version: '2.0', definitions: { A: { doc: 'hi' } } };
  assert.deepEqual(comparable(value), { meta: { compilerCsnFlavor: 'inferred' }, $version: '2.0', definitions: { A: { doc: 'hi' } } });
  assert.equal(value.meta.creator, 'SAP');
  for (const changed of [ { ...value, $version: '3.0' }, { ...value, meta: { creator: 'SAP', compilerCsnFlavor: 'parsed' } }, { ...value, definitions: {} } ]) {
    assert.ok(differences(comparable(value), comparable(changed)).length);
  }
});
test('comparison ignores object order but preserves arrays, types and property presence', () => {
  assert.deepEqual(differences({ a: 1, b: 2 }, { b: 2, a: 1 }), []);
  for (const [a, b] of [[[1, 2], [2, 1]], [{ x: 1 }, { x: '1' }], [{ x: null }, {}], [[], [1]]]) assert.ok(differences(a, b).length);
});
test('diagnostics compare code and severity exactly', () => {
  assert.deepEqual(diagnosticDifferences([{ code: 'enum-undefined', severity: 'warning' }], [{ code: 'enum-undefined', severity: 'warning' }]), []);
  assert.ok(diagnosticDifferences([{ code: 'enum-undefined', severity: 'warning' }], [{ code: 'enum-undefined', severity: 'error' }]).length);
});
