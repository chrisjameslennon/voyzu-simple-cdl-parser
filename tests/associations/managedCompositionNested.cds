// nested managed compositions of many
// parent composition contains another composition

entity Products {
  key ID : Integer;
  name   : String;
}

aspect OrderLine {
  key lineNo : Integer;

  product : Association to Products
    @assert.integrity: 'DB';

  quantity : Integer;
}

aspect Shipment {
  key shipmentNo : Integer;

  lines : Composition of many OrderLine;
}

entity SalesOrders {
  key ID : Integer;

  shipments : Composition of many Shipment;
}
