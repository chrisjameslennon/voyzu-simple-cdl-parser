// enum validated (as a range)

type Status : String enum {
  active;
  inactive;
  suspended;
}

entity User {
  key id : Integer;

  @assert.range
  status : Status;
}
