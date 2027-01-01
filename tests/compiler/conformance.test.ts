import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { compile, toCsn, loadSources, CompilationError } from '../../src/simple-cdl/compiler.ts';
import { comparable, differences, diagnosticDifferences } from './comparison.ts';

const root = path.resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(path.join(import.meta.dirname, 'fixtures.json'), 'utf8')) as {
  fixtures: { file: string; outcome: string; errorType?: string; golden?: string; docComments: boolean; diagnostics: { code: string; severity: string }[] }[];
};
test('manifest covers every source exactly once', () => {
  const actual = readdirSync(root, { recursive: true }).filter(f => typeof f === 'string' && f.endsWith('.cds')).map(f => String(f).replaceAll('\\', '/')).sort();
  assert.deepEqual(manifest.fixtures.map(f => f.file).sort(), actual);
});
for (const fixture of manifest.fixtures) test(`CSN ${fixture.file}`, () => {
  const options = { docComments: fixture.docComments };
  if (fixture.outcome !== 'supported') {
    assert.throws(() => compile(loadSources(path.join(root, fixture.file), options), options), (error: unknown) => {
      assert.ok(error instanceof CompilationError);
      assert.equal(error.name, fixture.errorType); return true;
    }); return;
  }
  const model = compile(loadSources(path.join(root, fixture.file), options), options);
  const expected = JSON.parse(readFileSync(path.join(root, fixture.golden!), 'utf8'));
  assert.deepEqual(differences(comparable(expected), comparable(toCsn(model))), []);
  assert.deepEqual(diagnosticDifferences(fixture.diagnostics, model.diagnostics), []);
});
