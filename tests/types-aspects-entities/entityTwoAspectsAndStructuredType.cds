// more complex entity combination

type Address {
  street : String;
  city   : String;
}

aspect Named {
  name : String;
}

aspect Contactable {
  address : Address;
}

entity Customer : Named, Contactable {
  key id : Integer;
}
