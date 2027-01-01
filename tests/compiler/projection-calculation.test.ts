import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileToCsn } from '../../src/simple-cdl/compiler.ts';
import { members } from '../../src/simple-cdl/contracts/model.ts';
const expression = {xpr:[{ref:['a']},'*',{val:2}]};
for(const stored of [false,true]) for(const imported of [false,true]) for(const included of [false,true]){
 test('projected calculation '+JSON.stringify({stored,imported,included}),()=>{
  const base='entity E { key id: Integer; a: Integer; b: Integer = a * 2'+(stored?' stored':'')+'; }';
  const projection='entity P as projection on E { id, '+(included?'a, ':'')+'b };';
  const sources=imported?[{filename:'projection.cds',text:"using { E } from './base'; "+projection},{filename:'base.cds',text:base}]:[{filename:'model.cds',text:base+projection}];
  const csn=compileToCsn(sources);
  assert.deepEqual(members(csn.definitions.P.elements).b.$calc,included?expression:true);
  assert.deepEqual(members(csn.definitions.E.elements).b.value,{...(stored?{stored:true}:{}),...expression});
 });
}
test('nested expression, partial dependencies, excluding and chained projections',()=>{
 const csn=compileToCsn([{filename:'model.cds',text:`
 entity E { key id: Integer; a: Integer; c: Integer; b: Integer = (a + c) * 2; }
 entity P as projection on E { id, b, a, c };
 entity Q as projection on E { id, b, a };
 entity R as projection on E excluding { c };
 entity S as projection on P { id, b, a };
 entity T as projection on P { * };
 `}]);
 const calc=(name:string)=>members(csn.definitions[name].elements).b.$calc;
 assert.deepEqual(calc('P'),{xpr:[{xpr:[{ref:['a']},'+',{ref:['c']}]},'*',{val:2}]});
 assert.equal(calc('Q'),true);
 assert.equal(calc('R'),true);
 assert.equal(calc('S'),true);
 assert.deepEqual(calc('T'),calc('P'));
});
