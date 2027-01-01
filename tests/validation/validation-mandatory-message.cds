// mandatory validation message

entity Person {
  key id : Integer;

  @mandatory
  @mandatory.message: 'Name is required'
  name : String;
}
