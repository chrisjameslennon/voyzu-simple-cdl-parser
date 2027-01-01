// Annotation propagation through a chain of derived types.
@test.label: 'Code'
type Code : String(45);

type CustomerCode : Code;

entity Customer {
  key id : Integer;
  code   : CustomerCode;
}
