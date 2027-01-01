// entity with an inline / anonymous enum

entity Ticket {
  key id : Integer;

  status : String enum {
    open;
    closed;
  };
}
