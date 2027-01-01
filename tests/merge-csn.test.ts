import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeCsn, toFlow, DuplicateDefinitionError, InvalidCsnImportError } from '../src/simple-cdl/index.ts';

const entity = { kind: 'entity', elements: { id: { key: true, type: 'cds.Integer' } } };
const model = (definitions: object) => ({ definitions, $version: '2.0', meta: { creator: 'fixture', compilerCsnFlavor: 'inferred' } });

test('merges shared imports and cross-model relationships without mutating inputs', () => {
  const customer = { ...entity, '@example.label': 'Customer', $location: { file: 'customer.cds', line: 1 } };
  const inputs = [
    { name: 'customers', csn: model({ 'shop.Customer': customer }) },
    { name: 'orders', csn: model({
      'shop.Customer': { ...customer, $location: { file: '../customers/customer.cds', line: 1 } },
      'shop.Order': { kind: 'entity', elements: { ...entity.elements,
        customer: { type: 'cds.Association', target: 'shop.Customer', keys: [{ref:['id']}] },
      } },
    }) },
  ];
  const before = structuredClone(inputs);
  const merged = mergeCsn(inputs);
  assert.deepEqual(Object.keys(merged.definitions), ['shop.Customer','shop.Order']);
  assert.equal(merged.definitions['shop.Customer']['@example.label'], 'Customer');
  assert.deepEqual(merged.definitions['shop.Customer'].$location, customer.$location);
  assert.equal(toFlow(merged).edges[0].target, 'shop.Customer');
  assert.deepEqual(mergeCsn(inputs), merged);
  assert.deepEqual(inputs, before);
});

test('resolves references across inputs and retains composition entities', () => {
  const merged = mergeCsn([
    {name:'parent',csn:model({'shop.Parent':{kind:'entity',elements:{...entity.elements,
      children:{type:'cds.Composition',target:'shop.Parent.children',cardinality:{max:'*'},on:[{ref:['children','parent']},'=',{ref:['$self']}]},
    }}})},
    {name:'children',csn:model({'shop.Parent.children':{kind:'entity',elements:{...entity.elements,
      parent:{type:'cds.Association',target:'shop.Parent',keys:[{ref:['id']}]},
    }}})},
  ]);
  const flow=toFlow(merged);
  assert.equal(flow.nodes.length,2);
  assert.ok(flow.edges.some(edge=>edge.type==='composition' && edge.target==='shop.Parent.children'));
});

test('conflicts identify both owners and the qualified definition', () => {
  assert.throws(()=>mergeCsn([
    {name:'first-app',csn:model({'shop.Customer':entity})},
    {name:'second-app',csn:model({'shop.Customer':{...entity,doc:'Different definition'}})},
  ]), error => error instanceof DuplicateDefinitionError && ['first-app','second-app','shop.Customer'].every(text=>error.message.includes(text)));
});

test('empty models are valid and malformed input uses the parser validation error', () => {
  assert.deepEqual(toFlow(mergeCsn([])), {nodes:[],edges:[]});
  assert.throws(()=>mergeCsn([{name:'bad',csn:{$version:'1.0',definitions:{}}}]),InvalidCsnImportError);
});
