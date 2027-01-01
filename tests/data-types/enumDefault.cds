// Entity with a default enum

type Status : String enum {
  open;
  closed;
}

entity Ticket {
  key id : Integer;
  status : Status default #open;
}
