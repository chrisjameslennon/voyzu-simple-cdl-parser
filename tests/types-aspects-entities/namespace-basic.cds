// simpler entity with a namespace

namespace voyzu.customer;

type Code : String(45);

entity Customer {
  key id : Integer;
  code   : Code;
}
