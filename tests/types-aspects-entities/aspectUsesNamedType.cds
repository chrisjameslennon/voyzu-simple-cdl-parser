// aspect with a named type (scalar) element

type Code : String(45);

aspect Coded {
  code : Code;
}

entity Customer : Coded {
  key id : Integer;
}
