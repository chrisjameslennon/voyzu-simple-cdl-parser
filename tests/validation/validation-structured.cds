// validation in a structured type

type Address {
  @mandatory
  street : String;

  @mandatory
  city : String;

  @assert.format: '^[0-9]{4}$'
  postcode : String(4);
}

entity Customer {
  key id : Integer;
  address : Address;
}
