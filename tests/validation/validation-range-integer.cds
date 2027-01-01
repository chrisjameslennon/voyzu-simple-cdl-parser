// integer validation range

entity Person {
  key id : Integer;

  @assert.range: [0, 130]
  age : Integer;
}
