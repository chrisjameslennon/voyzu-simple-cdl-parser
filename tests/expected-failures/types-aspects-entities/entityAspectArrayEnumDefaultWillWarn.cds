// reference to invalid enum.  SAP compiler accepts but warns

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
  status : Status default #junk;
}
