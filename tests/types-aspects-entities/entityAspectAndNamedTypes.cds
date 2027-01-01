// an entity that composes an aspect and includes a named type

type Code : String(45);
type Name : String(120);

aspect Coded {
  code : Code;
}

entity Customer : Coded {
  key id : Integer;
  name   : Name;
}
