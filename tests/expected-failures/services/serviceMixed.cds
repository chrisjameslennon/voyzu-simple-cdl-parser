// mixed supported service members
// named type, action, function and event

service CommercialService {

  type OperationResult {
    success : Boolean;
    message : String;
  }

  action cancelOrder(
    orderID : Integer
  ) returns OperationResult;

  function customerCredit(
    customerID : Integer
  ) returns Decimal(12,2);

  event OrderCancelled {
    orderID : Integer;
  }
}
