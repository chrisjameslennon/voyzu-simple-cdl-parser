import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileToCsn, compileArtifacts, artifactsFromCsn, toSql, toTypeScript, toTypeBox, toFlow } from '../../src/simple-cdl/compiler.ts';
import { downstreamNames } from '../../src/simple-cdl/csn/downstream-names.ts';
import { object, members } from '../../src/simple-cdl/contracts/model.ts';

const sources = (text: string) => [{filename:'composition.cds', text}];

test('SAP backlink in CSN; Voyzu backlink across downstream outputs', () => {
  const input = sources('entity Customer { key id: UUID; addresses: Composition of many { key addressNo: Integer; street: String; }; }');
  const csn = compileToCsn(input);
  const before = structuredClone(csn);
  const child = members(csn.definitions['Customer.addresses'].elements);
  assert.ok(child.up_);
  assert.equal(child.customer, undefined);
  assert.deepEqual(object(members(csn.definitions.Customer.elements).addresses).on, [{ref:['addresses','up_']},'=',{ref:['$self']}]);
  assert.match(toSql(csn).statements.join('\n'), /"customer_id" VARCHAR\(36\) NOT NULL/);
  assert.match(toTypeScript(csn), /"customer"\?: ICustomer/);
  assert.match(toTypeBox(csn), /"customer": Type.Optional/);
  const flow = toFlow(csn);
  const edge = flow.edges.find(e => e.id === 'Customer.addresses.customer');
  assert.ok(edge);
  assert.deepEqual(edge.data.fromFields, ['customer_id']);
  assert.deepEqual(edge.data.toFields, ['id']);
  assert.deepEqual(csn, before);
  const artifacts = compileArtifacts(input);
  assert.match(artifacts.typescript!, /"customer"\?: ICustomer/);
  assert.match(artifacts.typebox!, /"customer": Type.Optional/);
  assert.deepEqual(artifacts.csn, csn);
  assert.deepEqual(artifactsFromCsn(csn).sql, artifacts.sql);
});

test('nested generated keys and named aspects use immediate parent names', () => {
  const csn = compileToCsn(sources('aspect Line { key lineNo: Integer; } aspect Shipment { key shipmentNo: Integer; lines: Composition of many Line; } entity Order { key id: UUID; shipments: Composition of many Shipment; }'));
  const before = structuredClone(csn);
  const view = downstreamNames(csn);
  const line = members(view.definitions['Order.shipments.lines'].elements);
  assert.deepEqual(line.shipments.keys, [{ref:['order']},{ref:['shipmentNo']}]);
  const sql = toSql(csn).statements.join('\n');
  assert.match(sql, /"shipments_order_id"/);
  assert.match(sql, /"shipments_shipmentNo"/);
  const ts = toTypeScript(csn);
  assert.match(ts, /"order"\?: IOrder/);
  assert.match(ts, /"shipments"\?: IShipments/);
  assert.doesNotMatch(ts, /"up_"/);
  assert.deepEqual(csn, before);
});

test('explicit up_ associations remain unchanged', () => {
  const csn = compileToCsn(sources('entity Customer { key id: UUID; } entity Address { key id: UUID; up_: Association to Customer; }'));
  assert.match(toSql(csn).statements.join('\n'), /"up__id"/);
  assert.match(toTypeScript(csn), /"up_"\?: ICustomer/);
});

test('downstream collision does not invalidate canonical CSN', () => {
  const csn = compileToCsn(sources('entity Customer { key id: UUID; addresses: Composition of many { key addressNo: Integer; customer: String; }; }'));
  assert.ok(members(csn.definitions['Customer.addresses'].elements).up_);
  assert.throws(() => toSql(csn), /Generated downstream parent association customer conflicts/);
  assert.throws(() => toTypeScript(csn), /Generated downstream parent association customer conflicts/);
  assert.throws(() => toFlow(csn), /Generated downstream parent association customer conflicts/);
});
