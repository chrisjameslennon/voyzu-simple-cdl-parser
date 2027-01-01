import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileToCsn,toSql } from '../../src/simple-cdl/compiler.ts';
test('SAP compatibility is opt-in and does not mutate CSN',()=>{
 const csn=compileToCsn([{filename:'test.cds',text:"entity T { key id: Integer; } entity E { key id: Integer; t: Association to T; m: Map; s: String enum { A; B; }; children: Composition of many { key n: Integer; }; }"}]);
 const copy=structuredClone(csn);
 const normal=toSql(csn).statements.join('\n');
 const sap=toSql(csn,{sapCompatibility:true}).statements.join('\n');
 assert.match(normal,/CREATE TABLE "E"/);
 assert.match(normal,/CHECK/);
 assert.match(normal,/FOREIGN KEY/);
 assert.match(normal,/"e_id"/);
 assert.match(sap,/CREATE TABLE E /);
 assert.match(sap,/up__id/);
 assert.doesNotMatch(sap,/CHECK/);
 assert.match(sap,/FOREIGN KEY/);
 assert.equal(sap,toSql(csn,{sapCompatibility:true,integrity:'database'}).statements.join('\n'));
 assert.match(toSql(csn,{sapCompatibility:true,integrity:'database'}).statements.join('\n'),/ON DELETE CASCADE/);
 assert.deepEqual(csn,copy);
 assert.deepEqual(toSql(csn,{sapCompatibility:false}),toSql(csn));
});
test('SAP compatibility ignores custom identity and cascade annotations',()=>{
 const csn=compileToCsn([{filename:'test.cds',text:"entity E { @simplecdl.persistence.identity: true key id: Integer; @voyzu.persistence.cascadeDelete: false children: Composition of many { key n: Integer; }; }"}]);
 assert.match(toSql(csn).statements.join('\n'),/AS IDENTITY/);
 const sql=toSql(csn,{sapCompatibility:true,integrity:'database'}).statements.join('\n');
 assert.doesNotMatch(sql,/AS IDENTITY/);
 assert.match(sql,/ON DELETE CASCADE/);
});

test('explicit DB integrity overrides SAP default policy without changing normal Voyzu runtime policy',()=>{
 const csn=compileToCsn([{filename:'integrity.cds',text:"entity T { key id: Integer; } entity E { key id: Integer; a: Association to T @assert.integrity: 'DB'; b: Association to T @assert.integrity: true; c: Association to T @assert.integrity: false; d: Association to T @assert.integrity: 'RT'; e: Association to T; }"}]);
 for (const options of [{sapCompatibility:true,integrity:'runtime' as const}]) {
  const sql=toSql(csn,options).statements.join('\n');
  assert.match(sql,/ADD CONSTRAINT c__E_a\b/);
  assert.doesNotMatch(sql,/ADD CONSTRAINT c__E_[bcde]\b/);
 }
 const database=toSql(csn,{sapCompatibility:true}).statements.join('\n');
 assert.equal(database,toSql(csn,{sapCompatibility:true,integrity:'database'}).statements.join('\n'));
 for(const name of ['a','b','e']) assert.ok(database.includes('ADD CONSTRAINT c__E_'+name+'\n'));
 assert.doesNotMatch(database,/ADD CONSTRAINT c__E_[cd]\b/);
 assert.doesNotMatch(toSql(csn,{integrity:'runtime'}).statements.join('\n'),/ADD CONSTRAINT/);
});

test('cascade is determined exclusively by composition ownership in both modes',()=>{
 const csn=compileToCsn([{filename:'cascade.cds',text:"entity T { key id: Integer; } entity E { key id: Integer; @voyzu.persistence.cascadeDelete: true t: Association to T; @voyzu.persistence.cascadeDelete: false children: Composition of many { key n: Integer; }; }"}]);
 for(const sapCompatibility of [false,true]){
  const fks=toSql(csn,{sapCompatibility}).statements.filter(x=>x.startsWith('ALTER TABLE'));
  assert.equal(fks.length,2);
  assert.doesNotMatch(fks.find(x=>x.includes('c__E_t'))!,/ON DELETE CASCADE/);
  assert.match(fks.find(x=>x.includes('c__E_children_'))!,/ON DELETE CASCADE/);
 }
});
