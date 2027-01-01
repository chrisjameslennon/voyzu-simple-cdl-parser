// read only validation

entity Person {
  key id : Integer;

  @readonly
  creationDate : Timestamp;

  name : String;
}
