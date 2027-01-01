// managed association - many purchase orders to one supplier

entity Suppliers {
  key ID : Integer;
  name   : String;
}

entity PurchaseOrders {
  key ID : Integer;
  orderDate : Date;

  supplier : Association to Suppliers
    @assert.integrity: 'DB';
}

