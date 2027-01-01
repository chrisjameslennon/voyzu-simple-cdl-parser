# SAP CDL Literal Fixtures

Small, annotation-free fixtures based on the literals listed in SAP's CDL
Language Preliminaries / Literals section.

## Positive fixtures with expected CSN

These use a scalar `default` so both input and expected CSN are available:

- `literalTrue`
- `literalFalse`
- `literalNull`
- `literalInteger`
- `literalDecimal`
- `literalExponentInteger`
- `literalExponentSmall`
- `literalString`
- `literalEscapedString`

## Positive parser-only fixtures

These contain SAP's documented literal syntax directly:

- `literalArray.cds` — `[ 1, 'two', {three:4} ]`
- `literalRecord.cds` — `{ foo:'boo', bar:'car' }`

No `.csn.jsonc` files are supplied for these two because SAP compiler/parser
output could not be captured in the current environment. They are intentionally
included as positive parser fixtures, assuming the documented literal syntax is
accepted.

## Negative full-model fixtures

- `literalArrayWillError.cds` — attempts to use an array literal as a default.
- `literalRecordWillFail.cds` — attempts to use a record literal as a structured default.

Each negative fixture has an `.expected-error.txt` companion.
