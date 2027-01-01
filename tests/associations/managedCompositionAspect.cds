// managed composition of many - named aspect
// aspect contains a managed association to another entity

entity Countries {
  key code : String(3);
  name     : String;
}

aspect Address {
  key addressNo : Integer;

  street : String;
  city   : String;

  country : Association to Countries
    @assert.integrity: 'DB';
}

entity Customers {
  key ID : Integer;
  name   : String;

  addresses : Composition of many Address;
}
