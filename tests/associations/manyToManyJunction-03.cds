// many-to-many - explicit junction entity
// junction entity carries an additional priority field

entity Customers {
  key ID : Integer;
  name   : String;
}

entity PriceLists {
  key ID : Integer;
  name   : String;
}

entity CustomerPriceLists {
  key customer : Association to Customers
    @assert.integrity: 'DB';

  key priceList : Association to PriceLists
    @assert.integrity: 'DB';

  priority : Integer;
}
