import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
export const referenceFile = path.join(import.meta.dirname, 'sap-reference.json');
export const csnOptions = { docComment: true };
export const sqlOptions = { sqlDialect: 'postgres', sqlMapping: 'plain', assertIntegrity: true, assertIntegrityType: 'DB' };
export function generateReference(file: string) {
  const sap = require('@sap/cds-compiler');
  const csn = sap.compileSync([path.join(root, file)], root, csnOptions);
  const sql = sap.to.sql(JSON.parse(JSON.stringify(csn)), sqlOptions) as string[];
  return { csn, sql };
}
export function generateBaseline() {
  const manifest = JSON.parse(readFileSync(path.join(import.meta.dirname, 'fixtures.json'), 'utf8'));
  const fixtures: Record<string, ReturnType<typeof generateReference>> = {};
  for (const fixture of manifest.fixtures) {
    if (fixture.outcome === 'supported') fixtures[fixture.file] = generateReference(fixture.file);
  }
  return { sapVersion: require('@sap/cds-compiler/package.json').version, csnOptions, sqlOptions, fixtures };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync(referenceFile, JSON.stringify(generateBaseline(), null, 2) + '\n');
}
