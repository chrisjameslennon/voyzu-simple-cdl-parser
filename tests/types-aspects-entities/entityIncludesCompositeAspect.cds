// entity with aspect with composition chain

aspect Identified {
  key id : Integer;
}

aspect Named {
  name : String;
}

aspect Primary : Identified, Named {
}

entity Customer : Primary {
  code : String;
}
