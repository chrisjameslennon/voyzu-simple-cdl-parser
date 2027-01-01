// regex validation

entity Person {
  key id : Integer;

  @assert.format: '^\S+@\S+\.\S+$'
  email : String(255);
}
