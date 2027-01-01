// Simple CDL projection fixture: project everything using an explicit `*`.
entity Source {
  id           : Integer;
  name         : String;
  internalField: String;
  creationDate : Timestamp;
}

entity ProjectionEverythingExplicitStar as projection on Source {
  *
};
