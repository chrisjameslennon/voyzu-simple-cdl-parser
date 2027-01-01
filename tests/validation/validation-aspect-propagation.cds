// mandatory validation propogates to entity element

aspect Named {
  @mandatory
  name : String;
}

entity Customer : Named {
  key id : Integer;
}
