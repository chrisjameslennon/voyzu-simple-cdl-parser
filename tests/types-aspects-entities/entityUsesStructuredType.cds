// Entity with a named (structured) type

type Address {
  street : String;
  city   : String;
}

entity Customer {
  key id  : Integer;
  address : Address;
}
