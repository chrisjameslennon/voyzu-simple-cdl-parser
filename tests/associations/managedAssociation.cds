// managed association - many sales orders to one customer

entity Customers {
  key ID : Integer;
  name   : String;
}

entity SalesOrders {
  key ID : Integer;
  orderDate : Date;

  customer : Association to Customers
    @assert.integrity: 'DB';
}
