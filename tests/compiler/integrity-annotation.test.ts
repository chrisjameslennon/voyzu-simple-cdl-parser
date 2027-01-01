import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileToCsn, toSql } from '../../src/simple-cdl/compiler.ts';
import { readFileSync } from 'node:fs';
import { comparable, differences } from './comparison.ts';
import { members } from '../../src/simple-cdl/contracts/model.ts';

test('DB integrity annotation matches SAP 7.2.1 CSN', () => {
  const fixture = new URL('../../further investigation/03-relationships/integrity-db.cds', import.meta.url);
  const csn = compileToCsn([{filename:'composition-02.cds',text:readFileSync(fixture,'utf8')}], {docComments:true});
  const expected = JSON.parse(readFileSync(new URL('../../further investigation/03-relationships/.generated/integrity-db/integrity-db.sap.csn.json', import.meta.url),'utf8'));
  assert.deepEqual(differences(comparable(expected),comparable(csn)),[]);
});

test('preserve DB without changing boolean integrity or other annotations', () => {
  const csn = compileToCsn([{filename:'integrity.cds',text:
    "entity T { key id: Integer; } entity E { key id: Integer; a: Association to T @assert.integrity: 'DB' @example: 'DB'; b: Association to T @assert.integrity: false; c: Association to T @assert.integrity: true; }"
  }]);
  const fields = members(csn.definitions.E.elements);
  assert.equal(fields.a['@assert.integrity'],'DB');
  assert.equal(fields.a['@example'],'DB');
  assert.equal(fields.b['@assert.integrity'],false);
  assert.equal(fields.c['@assert.integrity'],true);
  const sql = toSql(csn).statements.join('\n');
  assert.match(sql,/c__E_a/);
  assert.match(sql,/c__E_c/);
  assert.doesNotMatch(sql,/c__E_b/);
  assert.doesNotMatch(toSql(csn,{integrity:'runtime'}).statements.join('\n'),/ADD CONSTRAINT/);
});
