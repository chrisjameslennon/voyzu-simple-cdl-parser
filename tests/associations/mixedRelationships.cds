// mixed relationship model
// managed associations, junction entity, and managed compositions

entity Countries {
  key code : String(3);
  name     : String;
}

aspect Address {
  key addressNo : Integer;
  street        : String;
  city          : String;

  country : Association to Countries
    @assert.integrity: 'DB';
}

entity Customers {
  key ID : Integer;
  name   : String;

  addresses : Composition of many Address;
}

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

aspect SalesOrderLine {
  key lineNo : Integer;

  product : Association to Products
    @assert.integrity: 'DB';

  quantity  : Integer;
  unitPrice : Double;
}

entity SalesOrders {
  key ID : Integer;

  customer : Association to Customers
    @assert.integrity: 'DB';

  lines : Composition of many SalesOrderLine;
}
