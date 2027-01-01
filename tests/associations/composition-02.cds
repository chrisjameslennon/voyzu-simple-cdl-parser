// composition of many - explicit child entity
// child also has a managed association to a lookup entity

entity Countries {
  key code : String(3);
  name     : String;
}

entity Customers {
  key ID : Integer;
  name   : String;

  addresses : Composition of many CustomerAddresses
    on addresses.customer = $self;
}

entity CustomerAddresses {
  key ID : Integer;

  customer : Association to Customers
    @assert.integrity: 'DB';

  street : String;
  city   : String;

  country : Association to Countries
    @assert.integrity: 'DB';
}
