// Simple CDL projection fixture: project named elements.
//
// This corresponds to the supported Simple CDL form:
//   entity A as projection on Source { id, name };
//
entity Source {
  id           : Integer;
  name         : String;
  internalField: String;
  creationDate : Timestamp;
}

entity ProjectionNamedElements as projection on Source {
  id,
  name
};
