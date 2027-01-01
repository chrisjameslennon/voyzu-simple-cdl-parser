// custom-defined events
// simple and structured payloads

service CommercialService {

  event PriceChanged {
    productID : Integer;
    oldPrice  : Decimal(12,2);
    newPrice  : Decimal(12,2);
  }

  event OrderCancelled {
    orderID : Integer;
    reason  : String;
  }
}
