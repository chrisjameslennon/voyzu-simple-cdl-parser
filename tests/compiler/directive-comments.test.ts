import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileToCsn, parse } from '../../src/simple-cdl/compiler.ts';

for (const docComments of [false, true]) {
  test('comments before namespace with docComments=' + docComments, () => {
    const text = '/** File notes. */\n/** More notes. */\nnamespace erp;\n/** Entity notes. */\nentity Customer { key id: Integer; }';
    const csn = compileToCsn([{filename:'namespace.cds',text}], {docComments});
    assert.equal(csn.namespace,'erp');
    assert.equal(csn.definitions['erp.Customer'].doc,docComments ? 'Entity notes.' : undefined);
    const bare = compileToCsn([{filename:'bare.cds',text:'/** File notes. */ namespace erp; entity E { key id: Integer; }'}], {docComments});
    assert.equal(bare.definitions['erp.E'].doc,undefined);
  });
  test('comments before using with docComments=' + docComments, () => {
    const ast = parse("/** Import notes. */ using T from './t'; /** Entity notes. */ entity E { key id: Integer; }",'import.cds',{docComments});
    assert.equal(ast.imports[0].from,'./t');
    assert.equal(ast.declarations[0].doc,docComments ? 'Entity notes.' : undefined);
  });
}
