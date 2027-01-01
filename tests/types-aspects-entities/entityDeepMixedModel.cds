// a more complex entity

type Code : String(45);

type Address {
  street : String;
  city   : String;
}

type Tags : many String;

aspect Identified {
  key id : Integer;
}

aspect Coded {
  code : Code;
}

aspect Described {
  name    : String;
  address : Address;
  tags    : Tags;
}

aspect MasterData : Identified, Coded, Described {
}

entity Customer : MasterData {
  active : Boolean default true;
}
