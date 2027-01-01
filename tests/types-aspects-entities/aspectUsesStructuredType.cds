// aspect with a named type (structured) element

type Address {
  street : String;
  city   : String;
}

aspect Contactable {
  address : Address;
}

entity Customer : Contactable {
  key id : Integer;
}
