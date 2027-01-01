// enum validation - inline

entity Order {
  key id : Integer;

  @assert.range
  status : String enum {
    submitted;
    fulfilled;
    shipped;
    canceled;
  };
}
