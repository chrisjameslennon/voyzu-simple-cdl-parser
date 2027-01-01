// aspect including (inheriting) a named type

type Origin {
  countryOfBirth : String;
}

aspect Primary : Origin {
}

entity Author : Primary {
  key id : Integer;
  name   : String;
}
