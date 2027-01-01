// validation range with a message

entity Person {
  key id : Integer;

  @assert.range: [0, 130]
  @assert.range.message: 'Age must be between 0 and 130'
  age : Integer;
}
