import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import path from 'node:path';
import { compileArtifacts, loadSources, CompilationError } from '../../src/simple-cdl/compiler.ts';
import { comparable, differences, diagnosticDifferences } from './comparison.ts';

const root = path.resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(path.join(import.meta.dirname, 'fixtures.json'), 'utf8')) as {
  fixtures: { file: string; outcome: string; errorType?: string; golden?: string; docComments: boolean; diagnostics: { code: string; severity: string }[] }[];
};

for (const fixture of manifest.fixtures) test(`Generate artifacts: ${fixture.file}`, () => {
  const input = path.join(root, fixture.file);
  const options = { docComments: fixture.docComments };
  if (fixture.outcome !== 'supported') {
    assert.throws(() => compileArtifacts(loadSources(input, options), options), (error: unknown) => {
      assert.ok(error instanceof CompilationError);
      assert.equal(error.name, fixture.errorType);
      return true;
    });
    return;
  }

  const result = compileArtifacts(loadSources(input, options), options);
  const expected = JSON.parse(readFileSync(path.join(root, fixture.golden!), 'utf8'));
  assert.deepEqual(differences(comparable(expected), comparable(result.csn)), []);
  const base = input.slice(0, -4);
  // The .csn.json and .sap.* files are independent SAP references. Never write them here.
  const outputs: [string, string | undefined][] = [
    ['csn', JSON.stringify(result.csn, null, 2) + '\n'],
    ['sql', result.sql === undefined ? undefined : result.sql.join('\n\n') + '\n'],
    ['ts', result.typescript], ['typebox.ts', result.typebox],
    ['read.ts', result.typescriptRead], ['read.typebox.ts', result.typeboxRead],
    ['create.ts', result.typescriptCreate], ['create.typebox.ts', result.typeboxCreate],
    ['update.ts', result.typescriptUpdate], ['update.typebox.ts', result.typeboxUpdate],
    ['flow.json', result.flow ? JSON.stringify(result.flow, null, 2) + '\n' : undefined],
  ];
  for (const [suffix, content] of outputs) {
    const output = base + '.' + suffix;
    if (content === undefined) rmSync(output, { force: true });
    else if (!existsSync(output) || readFileSync(output, 'utf8') !== content) writeFileSync(output, content);
  }
  if (result.flow) {
    const ids = new Set(result.flow.nodes.map(node => node.id));
    assert.equal(ids.size, result.flow.nodes.length, 'Flow node IDs must be unique');
    for (const edge of result.flow.edges) {
      assert.ok(ids.has(edge.source), `Unknown Flow source: ${edge.source}`);
      assert.ok(ids.has(edge.target), `Unknown Flow target: ${edge.target}`);
    }
  }
  if (result.hasEntities) {
    assert.equal(typeof result.typescript, 'string');
    assert.equal(typeof result.typebox, 'string');
    assert.equal(typeof result.typescriptRead, 'string');
    assert.equal(typeof result.typeboxRead, 'string');
    assert.ok(result.flow);
  }
});
