import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toSql } from '../../src/simple-cdl/sql/emitter.ts';
import { compileToCsn, loadSources, CompilationError } from '../../src/simple-cdl/compiler.ts';

const manifest = JSON.parse(readFileSync(new URL('./sql-fixtures.json', import.meta.url), 'utf8')) as {
  fixtures: { input: string; golden?: string; entry: string; outcome: string; code?: string }[];
};
const normalize = (s: string) => s.replaceAll('\r\n', '\n').replace(/\n$/, '');
for (const fixture of manifest.fixtures) test(`SQL ${fixture.input}`, () => {
  const input = JSON.parse(readFileSync(fixture.input, 'utf8'));
  if (fixture.outcome === 'excluded') {
    assert.throws(() => toSql(input), (e: unknown) => {
      assert.ok(e instanceof CompilationError); assert.equal(e.diagnostics[0].code, fixture.code); return true;
    }); return;
  }
  const before = JSON.stringify(input);
  const expected = normalize(readFileSync(fixture.golden!, 'utf8'));
  assert.equal(normalize(toSql(input).statements.join('\n\n')), expected);
  assert.equal(JSON.stringify(input), before);
  const options = { docComments: true };
  const ownCsn = compileToCsn(loadSources(fixture.entry, options), options);
  assert.equal(normalize(toSql(ownCsn).statements.join('\n\n')), expected);
});
