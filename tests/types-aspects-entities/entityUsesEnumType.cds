// Entity with an enum type

type Status : String enum {
  open;
  closed;
}

entity Ticket {
  key id : Integer;
  status : Status;
}
