// validation directly on an entity element

entity Contact {
  key id : Integer;

  @mandatory
  emails : many String;
}
