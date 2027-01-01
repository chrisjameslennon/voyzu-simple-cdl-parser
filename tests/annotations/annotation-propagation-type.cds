// Annotation propagation through a named type.
@test.label: 'Code'
type Code : String(45);

entity Customer {
  key id : Integer;
  code   : Code;
}
