// inline validation in a structured element

entity Customer {
  key id : Integer;

  address : {
    @mandatory
    street : String;

    @assert.format: '^[0-9]{4}$'
    postcode : String(4);
  };
}
