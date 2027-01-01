# Simple Conceptual Data Language

Simple Conceptual Data Language is a subset of SAP's [Conceptual Data Language](https://cap.cloud.sap/docs/cds/cdl). This specification does not seek to create an alternate version of SAP's specification, or extend the specification in any way. The core data modelling features have been retained, while removing some of the more complex areas of the specification. 

The motivation is to lower the barrier to creating open source CDL parsers, as SAP's parser is proprietary. Thus enabling a wider audience to benefit from the great work SAP has done in developing the flexible, powerful data modeling language that is CDL.

This document specifies the supported CDL language subset and its inferred CSN representation. Downstream generation is specified separately in the [parser output specifications](parser-specs.md).

## Simple CDL Language

### Definitions

- (CDS) source file   = one .cds file
- model               = one or more source files considered together
- definition          = A named "thing", e.g. entity/type/aspect/etc.

### Denotation of a Simple CDL file

To designate a .cds file as a Simple CDL file place a `@voyzu.simplecdl` annotation towards the top of the file, before any definitions

### Language Preliminaries

https://cap.cloud.sap/docs/cds/cdl#language-preliminaries

- Keywords & Identifiers
- Built-in Types (limited)
- Literals
- Model Imports
- Namespaces
- Comments

The supported built-in scalar types are `UUID`, `Boolean`, `Integer`, `Double`, `Date`, `Time`, `Timestamp`, `String`, `LargeString` and `Map`. Other built-in types are outside the supported Simple CDL subset. See the [data types matrix](parser-specs.md#data-types-matrix) for the supported mappings and alternatives. Named types may derive from supported types.

Doc comments - that is comments in the jsdoc comment style (```/** a comment **/```) - are always compiled into the csn output

The following exclusions apply:

- The `context` keyword is not supported

### Entities and type definitions

https://cap.cloud.sap/docs/cds/cdl#entities--type-definitions

- Entity Definitions
- Type Definitions
- Structured Types
- Arrayed Types
- Virtual Elements
- Calculated Elements (limited)
- Default Values (limited)
- Type References
- Constraints
- Enums

The specification is supported, with the following amendment:

- Undefined enum values are compilation errors, not warnings.
- Calculated Elements. Only a limited subset of calculations are supported. Only the supported operators (below) and the built in literals are supported.
- Default Values. Only a limited subset of calculations are supported. Only the supported operators (below) and the CDL literals are supported.

#### Supported Operators

| Operator | Description | Example |
| --- | --- | --- |
| `\|\|` | String concatenation. | `'Hello ' \|\| world` |
| `*`, `/`, `%` | Multiplication, division, and modulo*. | `price * quantity` |
| `+`, `-` | Addition and subtraction. | `price + tax` |
| `<`, `>`, `<=`, `>=` | Comparison. | `price < 100` |
| `=`, `==`, `!=`, `<>` | Equality. | `price == 100` |
| `is null`, `is not null` | Null checks (postfix). | `price is null` |
| `like`, `not like` | Pattern matching. | `name like 'A%'` |
| `between-and` | Range checking. | `x between 1 and 10` |
| `case-when-then` | Case checking. | `case when 1 then 2 end` |
| ~~`exists`, `not exists`~~ | ~~Existence checking (prefix).~~ | ~~`where exists books[stock > 100]`~~ |
| `and`, `or` | Logical operators. | `x>1 or y<2` |

Bivalent `==` and `!=` Operators

In addition to standard SQL's = and <> operators, CXL also supports == and != as bivalent variants as opposed to the trivalent semantics of = and <> when it comes to null handling. Learn more about this in the Bivalent == and != Operators section of the databases documentation.

Ternary `?:` Operator

In addition to the standard SQL case when then expression, CXL also supports the ternary ?: operator as a more concise syntax for simple case expressions. Learn more about this in the Ternary ?: Operator section of the databases documentation.

##### Supported operator notes

- `*` the modulo (%) operator is documented as supported, but rejected by SAP's CDS Compiler version 7.1.1
- `exists` and `not exists` operators are not supported

### Views & Projections

https://cap.cloud.sap/docs/cds/cdl#views--projections

General SELECT queries are not supported. The restricted projection syntax below is supported and generates SQL views.

Only a small subset of projections are supported as follows:

- Project everything:

```// Everything
entity A as projection on Source;
```

- Project named elements:

```// Explicit selection
entity A as projection on Source {
  id,
  name
}; 
```

- Project everything excluding named elements

```// Everything except
entity A as projection on Source {
  *
} excluding {
  internalField,
  creationDate
};
```

Field renaming and expressions are not supported

### Associations

https://cap.cloud.sap/docs/cds/cdl#associations

- ~~To-one unmanaged associations~~
- Managed (To-One) Associations
- ~~To-many Associations~~
- Many-to-many Associations (limited)
- Compositions
- Managed Compositions of Aspects
- ~~Publish Associations in Projections~~

The specification is supported with the following exclusions:

- General unmanaged associations and compositions are outside the supported subset. Explicit composition backlinks and the corresponding simple ON conditions are supported by the current implementation.
- To-many Associations
- Publish Associations in Projections

The specification has the following limitations:

- Many-to-many relationships are supported only by explicitly defining a junction (link) entity. The recommendation is that both parent entities compose the same junction entity.


### Annotations

https://cap.cloud.sap/docs/cds/cdl#annotations

- Annotation Syntax
- Annotation Targets
- Annotation Values (limited)
- Records as Syntax Shortcuts
- Annotation Propagation
- ~~Expressions as Annotation Values~~
- ~~Extend Array Annotations~~

The following limitations apply to annotation support

- Only a subset of annotation values are supported as below:

Supported Annotation values:

- @aFlag //= true, if no value is given
- @aBoolean: false
- @aString: 'foo'
- @anInteger: 11
- @aDecimal: 11.1
- @anArray: [1, 'two', {three: 4}]
- @aRecord: {foo: 'boo', bar: 'car'}

Arrays and records may contain supported annotation values, including nested arrays and records.

The following annotation features are not supported:

- Expressions as Annotation Values
- Extend Array Annotations

#### General annotation support

Arbitrary annotation names are supported, including SAP-defined and custom annotations, subject to the syntax, target and value restrictions above. Annotations are resolved, propagated and represented in CSN according to SAP CDL semantics. For SAP 7.2.1 CSN compatibility, the annotation value `@assert.integrity: 'DB'` is preserved as a string. Boolean values remain unchanged. Supporting an annotation at the language level does not imply that a downstream generator implements its meaning. The effects of annotations on generated artifacts are defined in the [output specifications](parser-specs.md).

### Aspects

https://cap.cloud.sap/docs/cds/cdl#aspects

- The extend Directive
- The annotate Directive
- Named Aspects
- Shortcut Syntax :
- Extending Views / Projections (limited)

The specification is supported with the following limitations:

- Views are not supported
- When extending a Projection using expressions, only the limited subset of expressions described above are supported

### Services

Services are not supported. Service declarations are rejected during CDL compilation.

## Parsing

The Voyzu and the SAP parser compile CDL into an intermediary format - Core Schema Notation (CSN). This CSN is then the canonical source for downstream file generation.

With the proviso that only a subset of Conceptual Data Language (CDL) is supported, the Voyzu parser will generate CSN that is identical to CDL generated by SAP's parser. Any divergence is considered a bug and can be logged as such.

SQL generated by the Voyzu parser is almost identical to SQL generated by the SAP parser - differing only in a few [documented ways](./parser-specs.md#sql)

For parser specifications see [parser output specifications](parser-specs.md)
