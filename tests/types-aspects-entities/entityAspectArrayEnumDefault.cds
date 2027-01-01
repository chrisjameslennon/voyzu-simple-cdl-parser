// entity includes an element which is an enum and sets a default
// note the hash is used to indicate an enum value

type Status : String enum {
  active;
  inactive;
}

type Tags : many String;

aspect Taggable {
  tags : Tags;
}

entity Customer : Taggable {
  key id : Integer;
  status : Status default #active;
}
