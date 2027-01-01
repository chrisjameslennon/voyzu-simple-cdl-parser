import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, CompilationError } from '../../src/simple-cdl/compiler.ts';

for (const [code, text] of [
  ['CdlSyntaxError', 'entity A { id : ; }'],
  ['DuplicateDefinitionError', 'type A : String; type A : Integer;'],
  ['DuplicateDefinitionError', 'entity A { id : Integer; id : String; }'],
  ['UnresolvedReferenceError', 'type A : Missing;'],
  ['CircularReferenceError', 'type A : B; type B : A;'],
  ['CircularReferenceError', 'aspect A : B {}; aspect B : A {};'],
  ['ImportError', "using A from './missing'; entity B { id: Integer; }"],
  ['UnsupportedFeatureError', 'entity A { key id: Integer; other: Association to many A; }'],
  
  ['UnsupportedDefinitionError', 'service S { entity A { id: Integer; } }'],
  ['UnsupportedFeatureError', '@a: [(0), _] type A: Integer;'],
  ['UnsupportedFeatureError', 'entity A { key id: Integer; other: Association to A; } entity B as projection on A;'],
  ['InvalidDefinitionError', "type A: Integer default 'hello';"],
  ['InvalidDefinitionError', 'type A: String(-1);'],
  ['DuplicateDefinitionError', 'type A: String enum { a; a; };'],
  ['CdlSyntaxError', 'entity A { a: Integer; b: Integer = a + stored; }'],
  ['CdlSyntaxError', 'entity A { a: Integer; b: Integer = a a stored; }'],
  ['CdlSyntaxError', 'entity A { a: Integer; b: Integer = a ? 1 stored; }'],
  ['UnsupportedFeatureError', 'entity A { a: Integer; b: Boolean = exists a stored; }'],
  ['UnsupportedFeatureError', 'entity A { a: Integer; b: Boolean = a in (1) stored; }'],
  ['UnresolvedReferenceError', 'entity A { b: Integer = missing + 1 stored; }'],
  ['UnsupportedDefinitionError', 'service S { action a(x: Missing); }'],
  ['CircularReferenceError', 'entity A { a: type of b; b: type of a; }'],
  
  ['UnsupportedDefinitionError', 'context C {};'],
  ['UnsupportedFeatureError', 'entity P as select from E;'],
  ['UnsupportedFeatureError', 'entity E { a: Integer; } entity P as projection on E { a as b };'],
  ['UnsupportedDefinitionError', 'service S {} extend S with {};'],
  ['UnsupportedDefinitionError', 'service S {} type T: S;'],
]) test(`diagnostic ${code}: ${text}`, () => {
  assert.throws(() => compile([{ filename: 'input.cds', text }]), (error: unknown) => {
    assert.ok(error instanceof CompilationError); assert.equal(error.name, code);
    assert.equal(error.diagnostics[0].severity, 'error'); assert.equal(error.diagnostics[0].span.file, 'input.cds');
    assert.ok(error.diagnostics[0].span.line > 0); return true;
  });
});

for (const [code, entry] of [
  ['ImportError', "using Missing from './other'; type T: String;"],
  ['UnresolvedReferenceError', "using other as lib from './other'; type T: lib.Missing;"],
  ['ImportError', "using { other.A as X, other.A as X } from './other';"],
]) test(`import diagnostic ${code}`, () => {
  assert.throws(() => compile([
    { filename: '/entry.cds', text: entry },
    { filename: '/other.cds', text: 'namespace other; type A: String;' },
  ]), (error: unknown) => {
    assert.ok(error instanceof CompilationError); assert.equal(error.name, code); return true;
  });
});

test('recognised unsupported built-in types differ from unknown named types', () => {
  assert.throws(() => compile([{ filename: 'input.cds', text: 'type A : Decimal(12,2);' }]), {name:'UnsupportedTypeError'});
  assert.throws(() => compile([{ filename: 'input.cds', text: 'type A : Missing;' }]), {name:'UnresolvedReferenceError'});
  assert.doesNotThrow(() => compile([{ filename: 'input.cds', text: 'type A : String; type B : A; type C : B;' }]));
});
