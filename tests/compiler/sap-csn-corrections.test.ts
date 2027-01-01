import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileToCsn, toSql } from '../../src/simple-cdl/compiler.ts';
import { comparable, differences } from './comparison.ts';
const root = new URL('../', import.meta.url);
for (const file of ['associations/integrity-db','constraints-and-values/nonstored-calculation','constraints-and-values/timestamp-current','constraints-and-values/virtual-element','projections/calculated-association-path','projections/join-aliases']) {
  test('SAP 7.2.1 CSN and SQL: '+file, () => {
    const [folder,name] = file.split('/');
    const base = folder+'/.generated/'+name+'/'+name;
    const csn = compileToCsn([{filename:name+'.cds',text:readFileSync(new URL(file+'.cds',root),'utf8')}],{docComments:true});
    const expected = JSON.parse(readFileSync(new URL(base+'.sap.csn.json',root),'utf8'));
    assert.deepEqual(differences(comparable(expected),comparable(csn)),[]);
    const sql = toSql(csn).statements.join('\n\n')+'\n';
    assert.equal(sql,readFileSync(new URL(base+'.sql',root),'utf8'));
    assert.deepEqual(toSql(expected).statements,toSql(csn).statements);
  });
}
