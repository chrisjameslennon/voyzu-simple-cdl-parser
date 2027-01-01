// custom unbound actions
// no return, scalar return, named structured return

service CommercialService {

  type Result {
    success : Boolean;
    message : String;
  }

  action refresh();

  action cancelOrder(
    orderID : Integer,
    reason  : String
  );

  action createCustomer(
    name : String
  ) returns Integer;

  action validateOrder(
    orderID : Integer
  ) returns Result;
}
