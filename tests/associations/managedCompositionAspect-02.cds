// managed composition of many - named aspect
// commercial order-line example

entity Products {
  key ID : Integer;
  name   : String;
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
  orderDate : Date;

  lines : Composition of many SalesOrderLine;
}
