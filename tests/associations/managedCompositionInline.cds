// managed composition of many - inline aspect
// generated child contains a managed association to another entity

entity Countries {
  key code : String(3);
  name     : String;
}

entity Customers {
  key ID : Integer;
  name   : String;

  addresses : Composition of many {
    key addressNo : Integer;

    street : String;
    city   : String;

    country : Association to Countries
      @assert.integrity: 'DB';
  };
}
