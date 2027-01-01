// custom unbound functions
// scalar, named structured and inline structured returns

service CommercialService {

  type Summary {
    count : Integer;
    total : Decimal(12,2);
  }

  function countOrders() returns Integer;

  function orderTotal(
    orderID : Integer
  ) returns Decimal(12,2);

  function summary() returns Summary;

  function lookupCustomer(
    customerID : Integer
  ) returns {
    found : Boolean;
    name  : String;
  };
}
