// validation message

entity Person {
  key id : Integer;

  @assert.format: '/^\S+@\S+\.\S+$/'
  @assert.format.message: 'Provide a valid email address'
  email : String(255);
}
