// various validation on a projection

entity Customer {
  key id : Integer;

  @mandatory
  name : String;

  @assert.range: [0, 130]
  age : Integer;

  notes : String;
}

entity CustomerSummary as projection on Customer {
  id,
  name,
  age
};
