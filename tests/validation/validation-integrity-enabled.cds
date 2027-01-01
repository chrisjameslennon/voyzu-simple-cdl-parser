// explicitly enable integrity validation for an association

entity Authors {
  key id : Integer;
}

entity Books {
  key id : Integer;

  @assert.integrity: 'DB'
  author : Association to Authors;
}
