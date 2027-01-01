// entity that composes two aspects

aspect Identified {
  key id : Integer;
}

aspect Named {
  name : String;
}

entity Customer : Identified, Named {
  code : String;
}
