// Simple CDL projection fixture: project everything except named elements.
//
// SAP's CQL/CDL projection syntax represents this as `*` plus an `excluding` clause.
// Simple CDL supports this structural form but not aliases, expressions, joins, filters, etc.
entity Source {
  id           : Integer;
  name         : String;
  internalField: String;
  creationDate : Timestamp;
}

entity ProjectionExcluding as projection on Source {
  *
} excluding {
  internalField,
  creationDate
};
