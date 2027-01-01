// validation with an open ended range

entity Person {
  key id : Integer;

  @assert.range: [(0), _]
  age : Integer;
}
