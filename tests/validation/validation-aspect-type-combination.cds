// validation through the chain

@assert.format: '^[A-Z0-9-]+$'
type Code : String(45);

aspect Coded {
  code : Code;
}

entity Customer : Coded {
  key id : Integer;
}
