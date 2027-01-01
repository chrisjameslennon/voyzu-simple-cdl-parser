// read only plus mandatory validation

entity User {
  key id : Integer;

  @readonly
  createdAt : Timestamp;

  @mandatory
  name : String;
}
