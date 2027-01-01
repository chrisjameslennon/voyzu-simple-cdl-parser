// regex validation

entity Person {
  key id : Integer;

  @assert.format: '^[A-Z0-9-]+$'
  code : String(45);
}
