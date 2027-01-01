// multiple managed associations from one source entity
// many sales orders to one customer and one sales person

entity Customers {
  key ID : Integer;
  name   : String;
}

entity SalesPeople {
  key ID : Integer;
  name   : String;
}

entity SalesOrders {
  key ID : Integer;

  customer : Association to Customers
    @assert.integrity: 'DB';

  salesPerson : Association to SalesPeople
    @assert.integrity: 'DB';
}
