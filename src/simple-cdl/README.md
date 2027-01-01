# Simple CDL compiler

This compiler emits inferred CSN, PostgreSQL SQL, TypeScript contracts, TypeBox schemas, Flow JSON, and structured diagnostics. It uses Chevrotain
for tokens and CST recognition, builds an independent source AST, resolves a
semantic model, then emits CSN. An independent SQL backend transforms that CSN
into a relational model and renders PostgreSQL SQL. No SAP code is called or
included in these generation paths. TypeScript and TypeBox share a domain-model
adapter and preserve nested structures and object relationships.

With Node 24 (the repository development version):

```sh
npm install
npm run assemble
npm run typecheck
npm test
```

The Node adapter is available from `@voyzu/simple-cdl-parser/node`:

```ts
import { compilePath } from '@voyzu/simple-cdl-parser/node';
compilePath('path/to/model.cds');
```

`compilePath` accepts a `.cds` file, `.csn` file or directory of CDL files. It writes outputs under `.generated/<source-stem>/` and, for a directory, also generates a merged model. `noSql`, `noTs`, `noTypebox` and `noFlow` disable corresponding outputs and preserve existing disabled files. All bundles are compiled before any output is written. The adapter returns written file paths, output directory and diagnostics. The package does not currently expose an npm CLI script.

```ts
import { parse, compile, toCsn, compileToCsn, loadSources } from './compiler.ts';

const sources = [{ filename: 'model.cds', text: 'entity Customer { key id: Integer; }' }];
const ast = parse(sources[0].text, sources[0].filename);
const model = compile(sources);
const csn = toCsn(model);
const sameCsn = compileToCsn(sources);
const fileSources = loadSources('tests/imports/importNamespaceAlias.cds');
```

`compileArtifacts(sources)` returns `{ csn, sql, typescript, typebox, flow, diagnostics }`.
`noSql`, `noTs`, `noTypebox` and `noFlow` omit the corresponding outputs.
`artifactsFromCsn(csn, options)` generates the same outputs from existing CSN.
`toSql(csn)` returns `{ statements, diagnostics }`; `toTypeScript(csn)`,
and `toTypeBox(csn)` each return source text. These APIs perform no filesystem writes
and leave input CSN unchanged. Existing CSN-only APIs retain their return types.

Contract generation lives in `typescript/` and `typebox/`, alongside `sql/`,
with shared inferred-CSN mapping in `contracts/`. The older app codegen package
is not imported. Generated TypeBox files use `typebox` 1.x, export `ModelSchemas`
and named `...Schema` values with inferred static types. TypeScript exports
interfaces for objects, aliases for value types, and operation types.
Both export operation parameters/results and event payloads.

Non-key contract presence and nullability use the `@simplecdl.transport.*` flags described in [the parser specification](../../docs/parser-specs.md). CDL keys are readonly and non-nullable, required on create and excluded from update, including SQL identity keys. Full/read fields are optional; create/update mandatory flags require presence in their respective contracts. `deny.delete` forbids null independently of presence. `deny.create`, `deny.update` and `deny.createAndUpdate` exclude fields from the corresponding write contracts. Computed fields are excluded from both. Conflicting flags are compilation errors. Legacy `@readonly`, `@mandatory`, `@voyzu.transport.createOnly` and SQL `not null` do not control these transport rules.

String and LargeString values must contain a non-whitespace character. The non-whitespace constraint and any `@assert.format` pattern are both applied. Strict objects are the default; `additionalProperties: true` explicitly allows extra properties. TypeScript reflects presence, nullability and scalar types, but does not perform runtime validation.

The supported scalar subset is enforced by the compiler and shared imported-CSN validator. Recognised excluded built-in types raise `UnsupportedTypeError`; there is no supported string fallback for excluded types.

TypeBox supplies the standard `date`, `time`, `date-time` and `uuid` validators; generated code does not implement custom validators for them. String/date ranges use registered comparison functions. Validation does not insert defaults or check database uniqueness/referential integrity.

Run `npm test` for the unified live SAP comparison suite, using the pinned development dependency SAP 7.2.1. One CDL file is one test; compilation, validation and comparisons run sequentially in memory. The suite checks named error classes for expected rejections, exact CSN and compatibility SQL equality, normal SQL sanity, generated TypeScript/TypeBox compilation and Flow consistency. It does not rewrite fixture outputs. `npm run typecheck` checks the engine and active test runner. Historical references and legacy scripts are not the active test oracle.

Flow JSON includes Markdown for entity details and relationships. Its internal renderer lives in `flow/markdown.ts`; standalone Markdown and Mermaid outputs are not provided. Documentation comments are always captured.

SQL targets PostgreSQL. Normal mode preserves case with double-quoted identifiers, enforces the 63-byte limit, adds enum and Map CHECK constraints, supports `@simplecdl.persistence.identity`, and renames generated composition backlinks. SAP compatibility mode (`sapCompatibility: true`) uses SAP plain naming and policy. Both modes generate database foreign keys by default; `false` and `RT` integrity annotations suppress them. Global runtime mode suppresses normal Voyzu foreign keys; in SAP compatibility mode explicit `DB` overrides runtime mode. Composition backlinks cascade; ordinary associations never cascade. There is no custom cascade annotation. SQL passthrough and persistence annotation effects are not implemented. See the output specification for paired SQL examples.

`compile` accepts supplied source texts and performs no filesystem reads.
Include every dependency when supplying sources directly; the first source is
the entry and determines the top-level CSN namespace. `loadSources` is the
separate Node filesystem adapter. Relative `.cds` imports are supported;
package resolution is not implemented.

Failures throw named subclasses of `CompilationError`, with messages and source locations where applicable. Warnings remain on `model.diagnostics`. Documentation comments are always captured and follow SAP propagation rules in canonical CSN. Downstream contract generation may inherit named-type documentation. The optional `@voyzu.simplecdl` marker is retained on the annotated definition and recorded on the source AST.

The fixture manifest is `tests/compiler/fixtures.json`. The SAP reference compiler always uses `docComment: true`. The live comparison ignores only `meta.creator` and JSON object property ordering; array ordering, value types, property presence, CSN version and flavor must match. Expected rejections are explicitly classified. The active suite is `tests/compiler/suite.test.ts`.

## Errors

Compiler failures are classified by exported Error subclasses (all extend CompilationError). There are no secondary error codes for failures. Catch by class or inspect the error name; message describes the specific problem. CDL failures retain source span and related locations where available. UnsupportedDefinitionError and UnsupportedTypeError identify recognised constructs outside Simple CDL; unknown names raise UnresolvedReferenceError. Unexpected implementation errors are not reclassified. InvalidCsnImportError identifies malformed imported CSN. Downstream generation errors are separate from language support errors.
