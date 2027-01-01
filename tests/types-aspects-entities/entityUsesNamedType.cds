// Entity with a named (scalar) type

type Code : String(45);

entity Customer {
  key id : Integer;
  code   : Code;
}
