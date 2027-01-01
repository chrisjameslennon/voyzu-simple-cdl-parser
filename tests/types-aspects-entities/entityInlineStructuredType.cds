// entity with an (anonymous) structured type element

entity Customer {
  key id : Integer;

  address : {
    street : String;
    city   : String;
  };
}
