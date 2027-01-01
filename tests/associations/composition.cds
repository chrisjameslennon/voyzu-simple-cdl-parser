// composition of many - explicit child entity
// child has managed associations to its parent and another entity

entity Products {
  key ID : Integer;
  name   : String;
}

entity SalesOrders {
  key ID : Integer;
  orderDate : Date;

  lines : Composition of many SalesOrderLines
    on lines.order = $self;
}

entity SalesOrderLines {
  key ID : Integer;

  order : Association to SalesOrders
    @assert.integrity: 'DB';

  product : Association to Products
    @assert.integrity: 'DB';

  quantity  : Integer;
  unitPrice : Double;
}
