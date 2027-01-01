// entity with simple structured named type

type Named {
  name : String;
}

entity Customer : Named {
  key id : Integer;
}
