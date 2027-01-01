// validation applied to a projection

entity Customer {
  key id : Integer;

  @mandatory
  name : String;

  @assert.format: '^[A-Z0-9-]+$'
  code : String(45);
}

entity CustomerInput as projection on Customer {
  id,
  name,
  code
};
