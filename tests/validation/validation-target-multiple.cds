// validation check that target relationship exists (prior to any db write) - multiple

entity Authors {
  key id : Integer;
  name   : String;
}

entity Publishers {
  key id : Integer;
  name   : String;
}

entity Books {
  key id : Integer;

  @assert.target
  author : Association to Authors;

  @assert.target
  publisher : Association to Publishers;
}
