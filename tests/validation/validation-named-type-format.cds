// validation applied to named type

@assert.format: '^[A-Z0-9-]+$'
type Code : String(45);

entity Customer {
  key id : Integer;
  code   : Code;
}
