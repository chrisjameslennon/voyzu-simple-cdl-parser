// validation check that target relationship exists (prior to any db write) - multiple

entity Authors {
  key id : Integer;
  name   : String;
}

entity Books {
  key id : Integer;
  title  : String;

  @assert.target
  author : Association to Authors;
}
