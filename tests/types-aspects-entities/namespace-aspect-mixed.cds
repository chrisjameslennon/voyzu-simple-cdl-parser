// composed entity with a namespace

namespace voyzu.identity;

type Code : String(45);

aspect Identified {
  key id : Integer;
}

aspect Coded {
  code : Code;
}

entity User : Identified, Coded {
  name : String;
}
