// disable integrity validation
// todo: not sure if we will support this

entity Authors {
  key id : Integer;
}

entity Books {
  key id : Integer;

  @assert.integrity: false
  author : Association to Authors;
}
