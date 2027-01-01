// many-to-many - explicit junction entity
// junction entity also carries relationship data

entity Products {
  key ID : Integer;
  name   : String;
}

entity PriceLists {
  key ID : Integer;
  name   : String;
}

entity PriceListItems {
  key product : Association to Products
    @assert.integrity: 'DB';

  key priceList : Association to PriceLists
    @assert.integrity: 'DB';

  price : Double;
}
