// extend keyword extension

aspect Named {
  name : String;
}

entity Customer {
  key id : Integer;
}

extend Customer with Named;
