# Parser and output generation specifications

The parser generates PostgreSQL SQL, TypeScript, TypeBox and Flow JSON from CSN.

The [CDL / CSN specification](spec.md) defines the supported language and the structure of CSN.

All generators use the same CSN. Generator-specific rules do not change the CSN or affect other generators.

## Model scope

CSN contains the complete resolved data model, including imported definitions.

Individual outputs are based on the entities defined in each source file and their required dependencies.

| Output | Individual | Merged |
|---|---|---|
| SQL | Yes | Yes |
| TypeScript | Yes | No |
| TypeBox | Yes | No |
| Flow JSON | Yes | Yes |

Merged SQL and Flow cover the complete model. Merged Flow also contains TypeScript and TypeBox code previews.

`mergeCsn([{ name, csn }, ...])` combines already resolved CSN models. It validates each input, preserves fully qualified definition names and deduplicates equivalent definitions. Equality includes annotations and documentation but ignores `$location`; the first equivalent definition retains its source locations. Conflicting definitions raise `DuplicateDefinitionError` identifying the definition and both inputs. Input metadata is preserved in `meta.sources`. Inputs are not modified. An empty input list produces valid empty CSN. Output generators resolve cross-model references against the combined definitions.

## Data types

### Supported types

| CDL | PostgreSQL | TypeScript | TypeBox |
|---|---|---|---|
| `UUID` | `VARCHAR(36)` | `string` | `Type.String` (uuid) |
| `Boolean` | `BOOLEAN` | `boolean` | `Type.Boolean` |
| `Integer` | `INTEGER` | `number` | `Type.Integer` |
| `Double` | `FLOAT8` | `number` | `Type.Number` |
| `Date` | `DATE` | `string` | `Type.String` (date) |
| `Time` | `TIME` | `string` | `Type.String` (time) |
| `Timestamp` | `TIMESTAMP` | `string` | `Type.String` (date-time) |
| `String(n)` | `VARCHAR(n)` | `string` | `Type.String` |
| `LargeString` | `TEXT` | `string` | `Type.String` |
| `Map` | `JSONB` | `Record<string, unknown>` | `Type.Record` |

Additional rules:

- `Integer` is a signed 32-bit integer, with a range of −2,147,483,648 to 2,147,483,647.
- `String` defaults to a maximum length of 255 characters.
- `String` and `LargeString` must contain at least one non-whitespace character. Values are not trimmed.
- `Time` and `Timestamp` transport values require a timezone. Timestamps are stored as UTC, without a timezone, in PostgreSQL.
- `Timestamp` supports fractional seconds without requiring a particular precision in TypeBox.
- `Map` represents a JSON object, not an array or scalar value. Nullable fields may contain SQL NULL.

### Unsupported types

| CDL type | Suggested alternative |
|---|---|
| `Int16`, `Integer16`, `Int32`, `Integer32`, `UInt8` | `Integer` |
| `Int64`, `Integer64` | `Integer` within its range, otherwise `String` for exact values |
| `Decimal(p,s)` | Scaled `Integer` for exact values within range; `Double` for approximate values |
| `DecimalFloat` | `Double` |
| `DateTime` | `Timestamp` |
| `Binary(n)`, `LargeBinary` | `String` containing a file reference |
| `Vector(n)` | `many Double`, without vector-search support |

CDL compilation and imported CSN validation use the same supported type registry.

Unsupported built-in types raise `UnsupportedTypeError`. Unknown named types are treated as unresolved references.

## SQL

SQL generation targets PostgreSQL and supports two modes:

- **Voyzu:** the default.
- **SAP compatibility:** based on SAP CDS Compiler 7.2.1 with PostgreSQL plain naming.

Both modes use the same CSN.

### Differences from SAP

| Behaviour | Voyzu | SAP compatibility |
|---|---|---|
| Identifier casing | Preserves original case | PostgreSQL plain naming |
| Identifier quoting | Always quoted | Quoted where required |
| Identifier length | Maximum 63 UTF-8 bytes | Limit not enforced |
| Name collision checks | Case-sensitive | Case-insensitive |
| Identity columns | Supported | Voyzu annotation ignored |
| Enum CHECK constraints | Generated | Not generated |
| Map object CHECK | Generated | Not generated |
| Generated composition backlink | Derived from parent name | `up_` |
| Explicit DB integrity in runtime mode | Ignored | Honoured |

SAP compatibility affects SQL generation only. TypeScript, TypeBox, Flow and CSN remain unchanged.

Exact compatibility is subject to conformance testing.

### Identifiers

Voyzu preserves the case of table, view, column, alias and constraint names. All identifiers are double-quoted, with embedded double quotes escaped.

The 63-byte limit and collision checks apply to the final database names, after flattening.

For example, Voyzu can generate separate tables named `"Item"` and `"item"`. SAP compatibility mode rejects this combination.

### Identity columns

The annotation `@simplecdl.persistence.identity: true` generates a PostgreSQL identity column.

```cds
entity Customer {
  @simplecdl.persistence.identity: true
  key id: Integer;
}
```

```sql
CREATE TABLE "Customer" (
  "id" INTEGER GENERATED BY DEFAULT AS IDENTITY NOT NULL,
  PRIMARY KEY("id")
);
```

The annotation must be boolean and apply to a scalar integer. Identity columns cannot have a default or calculated value.

Identity does not affect referential integrity or cascade behaviour.

### CHECK constraints

Voyzu generates CHECK constraints for enums and maps.

Enums are restricted to their underlying values, not their symbolic names.

```cds
status: String(8) enum {
  open = 'O';
  closed = 'C';
};
```

```sql
"status" VARCHAR(8) CHECK ("status" IN ('O', 'C'))
```

Maps are restricted to JSON objects.

```sql
"metadata" JSONB CHECK (jsonb_typeof("metadata") = 'object')
```

Both constraints allow SQL NULL on nullable columns. The Map constraint rejects JSON null, arrays and scalar JSON values.

### Compositions

For generated composition children, Voyzu derives the backlink name from the immediate parent's unqualified, lowercase entity name.

```cds
entity Customer {
  key id: Integer;

  addresses: Composition of many {
    key n: Integer;
  };
}
```

Voyzu generates:

```sql
CREATE TABLE "Customer" (
  "id" INTEGER NOT NULL,
  PRIMARY KEY("id")
);

CREATE TABLE "Customer_addresses" (
  "customer_id" INTEGER NOT NULL,
  "n" INTEGER NOT NULL,
  PRIMARY KEY("customer_id", "n")
);

ALTER TABLE "Customer_addresses"
ADD CONSTRAINT "c__Customer_addresses_customer"
FOREIGN KEY("customer_id")
REFERENCES "Customer"("id")
ON DELETE CASCADE
DEFERRABLE INITIALLY DEFERRED;
```

SAP compatibility uses `up__id` instead of `customer_id`.

Composite and nested parent keys are handled recursively. Explicitly declared associations are not renamed.

CSN retains SAP's generated `up_` association and ON expression. Naming collisions in generated output raise an error rather than changing CSN.

### Referential integrity

Both SQL modes generate database foreign keys by default.

| `@assert.integrity` | Database mode | Voyzu runtime mode | SAP runtime mode |
|---|---|---|---|
| Not specified | Generated | Not generated | Not generated |
| `DB` | Generated | Not generated | Generated |
| `RT` | Not generated | Not generated | Not generated |
| `false` | Not generated | Not generated | Not generated |

Foreign keys use `DEFERRABLE INITIALLY DEFERRED`. By default, PostgreSQL checks these constraints when the transaction commits.

Foreign keys belonging to composition backlinks use `ON DELETE CASCADE`. Ordinary associations do not cascade. There is no custom cascade annotation.

### Projections

CDL projections generate SQL views.

- Selected scalar columns are included.
- Virtual fields are omitted.
- Non-stored calculated fields are expanded into SQL expressions.
- Association paths in calculated expressions generate LEFT JOINs.

Explicit projection expressions, field aliases and published relationships are not supported.

### Statement order

SQL statements are generated in the following order:

1. Tables.
2. Views, in dependency order.
3. Foreign key constraints.

Projection sources and JOIN dependencies must exist before dependent views are created. Cyclic projection dependencies are rejected.

**Current limitation:** the generator orders direct projection sources but does not separately resolve dependencies introduced by generated JOINs.

### Other SQL rules

- `@assert.unique.*` generates a uniqueness constraint.
- `current_timestamp` is supported as an element default.
- Both SQL modes use the scalar mappings in the data types table.

### Unsupported persistence annotations

The following annotations are retained in CSN but their SQL effects are not implemented.

| Annotation | Intended SAP behaviour |
|---|---|
| `@sql.prepend` | Add SQL before a statement |
| `@sql.append` | Add SQL after a statement |
| `@cds.persistence.skip` | Skip database object generation |
| `@cds.persistence.exists` | Reference an existing database object |
| `@cds.persistence.table` | Generate a table instead of a view |

These are implementation limitations, not intentional differences from SAP. The SQL annotation audit is incomplete.

## TypeScript and TypeBox

TypeScript and TypeBox share the same data model, naming conventions and transport rules.

TypeScript generates interfaces and type aliases. TypeBox generates schemas that can be used for runtime validation.

### TypeScript output

- Object interfaces use an `I` prefix.
- Scalar and collection types use type aliases.
- Enums use literal unions.
- Named types are referenced by name.
- Computed fields are readonly.

TypeScript represents field types, presence and nullability but does not enforce runtime value constraints.

### TypeBox output

Each generated contract is a self-contained TypeScript module containing schemas and static type exports.

For example:

```cds
type Label: String(40);
```

```ts
import Type from "typebox";

export const ModelSchemas = Type.Module({
  Label: Type.String({
    minLength: 1,
    maxLength: 40,
    pattern: "\\S"
  })
});

export const LabelSchema = ModelSchemas["Label"];
export type Label = Type.Static<typeof LabelSchema>;
```

Custom format registration uses `typebox/format` where required.

### Contract variants

Both generators support four contract variants.

| Contract | Purpose |
|---|---|
| Full | Complete domain representation |
| Read | Read transport representation |
| Create | Fields accepted when creating an entity |
| Update | Fields accepted when updating an entity |

Create and update contracts exclude computed fields and fields restricted by the relevant transport annotations.

Create and update contracts are generated only when the corresponding contract contains declarations.

### Transport annotations

Transport annotations control which fields are included in contracts, whether they are required and whether they accept null.

They do not affect SQL or change CSN.

#### Element annotations

All annotations in the following table use the `@simplecdl.transport.` prefix.

| Annotation | Create | Update | Null allowed |
|---|---|---|---|
| None | Optional | Optional | Yes |
| `deny.create` | Excluded | Optional | Yes |
| `deny.update` | Optional | Excluded | Yes |
| `deny.createAndUpdate` | Excluded | Excluded | Yes |
| `deny.delete` | Optional | Optional | No |
| `deny.write` | Excluded | Excluded | No |
| `mandatory.onCreate` | Required | Optional | Yes |
| `mandatory.onUpdate` | Optional | Required | Yes |
| `mandatory.onCreateAndUpdate` | Required | Required | Yes |

All fields are included and optional in full and read contracts.

The nullability rules apply to all four contract variants.

`deny.delete` prevents a field from being set to null. It does not prevent deletion of an entity. It can be combined with mandatory annotations.

`deny.write` combines the behaviour of `deny.createAndUpdate` and `deny.delete`.

Use `not null` alongside `deny.delete` where the database should also enforce non-nullability.

#### Invalid combinations

- Denying an operation while making the field mandatory for that operation.
- Combining `deny.write` with any mandatory annotation.
- Combining `deny.create` and `deny.update`. Use `deny.createAndUpdate` instead.
- Combining `mandatory.onCreate` and `mandatory.onUpdate`. Use `mandatory.onCreateAndUpdate` instead.

The transport annotations replace the transport effects of `@readonly`, `@mandatory`, `@voyzu.transport.createOnly` and `not null`.

#### Entity annotations

| Annotation | Behaviour |
|---|---|
| `@simplecdl.transport.deny.write` | Excludes the entity as a root of create and update contracts. All fields are non-nullable in full and read contracts. |
| `@simplecdl.transport.deny.update` | Excludes the entity as a root of update contracts. |

Entity-level `deny.write` applies to inherited fields and relationships as well as directly declared fields.

Fields remain optional in full and read contracts. The annotation is not copied onto individual fields or displayed as a field attribute.

#### Key fields

Key fields follow their own transport rules.

| Contract | Key behaviour |
|---|---|
| Full | Optional, readonly, non-nullable |
| Read | Optional, readonly, non-nullable |
| Create | Required, non-nullable |
| Update | Excluded |

These rules also apply to SQL identity keys.

Annotations that deny creation or require an update of a key field are invalid.

### Named types and structures

Referenced named types are exported separately. References preserve the type name rather than expanding its definition.

Structured fields remain nested objects.

```cds
type Code: String(8);
type CustomerCode: Code;

type Address {
  city: String;
}

entity Customer {
  code: CustomerCode;
  address: Address;
}
```

The generated contracts include definitions for `Code`, `CustomerCode`, `Address` and `Customer`.

TypeBox rejects undeclared object properties by default. This can be overridden using the generator option `additionalProperties: true`.

### Inheritance

Fields inherited from aspects are included directly in the entity contract.

```cds
aspect Named {
  name: String(40);
}

entity Customer: Named {
  code: String(8);
}
```

The Customer contract contains both `name` and `code`.

Aspects used only for inheritance do not generate separate interfaces or schemas.

`type of` uses the referenced field's value type without inheriting its role as a key.

Projections use their resolved CSN fields.

### Associations and compositions

Associations reference target objects rather than flattened foreign key columns.

Compositions reference child objects. To-many compositions use arrays.

Recursive relationships and associations used as keys are supported when their targets are within the selected contract scope.

For example:

```cds
entity Employee {
  key code: String(8);
  manager: Association to Employee;
}
```

The corresponding full TypeBox schema entry is:

```ts
Employee: Type.Object({
  code: Type.Optional(
    Type.Readonly(
      Type.String({
        minLength: 1,
        maxLength: 8,
        pattern: "\\S"
      })
    )
  ),
  manager: Type.Optional(
    Type.Union([
      Type.Ref("Employee"),
      Type.Null()
    ])
  )
}, { additionalProperties: false })
```

Generated composition children have their own contracts, including children generated from named aspects.

Their parent relationship uses the same logical name as Voyzu SQL. For example, a SQL column named `customer_id` corresponds to a relationship named `customer`.

Explicit composition children retain their declared parent association.

Schema validation does not fetch related entities or check whether they exist in the database.

### Collections, enums and maps

| CDL construct | TypeScript | TypeBox |
|---|---|---|
| Collections | Arrays | `Type.Array` |
| Enums | Literal unions | `Type.Union` of literals |
| Maps | `Record<string, unknown>` | `Type.Record(Type.String(), Type.Unknown())` |

Numeric collection bounds in CSN are generated as `minItems` and `maxItems` in TypeBox.

### Value validation

TypeBox enforces the following value constraints.

| Constraint | Validation |
|---|---|
| String length | Minimum and maximum length |
| Non-empty strings | At least one non-whitespace character |
| Integer | Signed 32-bit range |
| UUID | Built-in UUID format |
| Date | Built-in date format |
| Time | Built-in time format |
| Timestamp | Built-in date-time format |
| `@assert.format` | Regular expression |
| `@assert.range` | Value range |
| `@simplecdl.transport.format: 'email'` | Built-in email format |

Email format applies to `String` and `LargeString`. It does not affect TypeScript, SQL, field presence or nullability.

String patterns are enforced in addition to the non-whitespace requirement.

Named types retain their constraints. Local overrides use `Type.With` after reference resolution.

For example:

```cds
@assert.range: [0, 100]
type Percentage: Integer;
```

```ts
Percentage: Type.Integer({
  minimum: 0,
  maximum: 100
})
```

String and temporal ranges use custom comparison formats. Their boundary and timezone behaviour requires further conformance testing.

Database uniqueness and referential integrity are not TypeBox validations. General `@assert` expression evaluation is not implemented.

### Documentation

CSN `doc` properties generate documentation comments and TypeBox `description` metadata.

Fields inherit documentation from their named type unless they provide their own documentation.

References with descriptions use `Type.With`:

```ts
Type.With(Type.Ref("Code"), {
  description: "Customer reference code"
})
```

Documentation does not affect validation.

`@title` and `@description` are not mapped to TypeBox descriptions.

The CDL resolver currently removes documentation from fields inherited through aspects. These fields can still inherit documentation from their named types.

### Dependency scope

Contracts include the selected entities and the named types they reference, following dependencies recursively.

Navigation fields pointing to entities outside the selected scope are omitted, except for managed composition aspects.

Unrelated imported definitions are not generated. Inherited aspect fields are included directly in their entity contracts.

Create and update contracts resolve their dependencies after excluding non-writable fields.

CSN retains the complete resolved model. Services are unsupported.

### Naming

Generated names use short, sanitised identifiers.

Namespace segments are added where necessary to resolve naming collisions.

For example:

```cds
type Sales.Code: String(8);
type Inventory.Code: String(12);
```

These generate the names `SalesCode` and `InventoryCode` when both types are required.

Remaining collisions and reserved export names are resolved using deterministic numeric suffixes.

## Flow JSON

Flow JSON represents the data model as a graph compatible with [React Flow](https://reactflow.dev/).

Entities are represented as nodes. Associations and compositions are represented as directed edges.

Flow contains model information only. Node positions, styling and layout are the responsibility of the viewer.

### Node data

Each node includes, where applicable:

- Markdown description.
- SQL, TypeScript and TypeBox code previews.
- TypeBox transport contract previews.
- Source CDL and filename.

### Edge data

Each edge includes:

- Relationship type.
- Source and target entities.
- Source and target field mappings.
- Markdown description.
- Foreign key SQL, where applicable.

### Example

```cds
entity Customer {
  key id: UUID;
}

entity SalesOrder {
  key id: UUID;
  customer: Association to Customer;
}
```

The following excerpt illustrates the graph structure, omitting code previews and descriptions.

```json
{
  "nodes": [
    {
      "id": "Customer",
      "type": "entity",
      "data": {
        "sourceFile": "sales.cds"
      }
    },
    {
      "id": "SalesOrder",
      "type": "entity",
      "data": {
        "sourceFile": "sales.cds"
      }
    }
  ],
  "edges": [
    {
      "id": "SalesOrder.customer",
      "source": "SalesOrder",
      "target": "Customer",
      "type": "association",
      "data": {
        "relationshipType": "association",
        "fromField": "customer",
        "toField": "id",
        "fromFields": ["customer_id"],
        "toFields": ["id"]
      }
    }
  ]
}
```

Markdown and generated code are embedded in the graph data. There are no standalone Markdown or Mermaid outputs.
