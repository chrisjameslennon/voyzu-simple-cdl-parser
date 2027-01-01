// Simple CDL projection fixture: project everything implicitly.
//
// SAP documents `as projection on` as the restricted projection form.
// This file is deliberately self-contained: Source is defined here and there are no imports.
// Omitting the projection body implicitly selects every element.
entity Source {
  id           : Integer;
  name         : String;
  internalField: String;
  creationDate : Timestamp;
}

entity ProjectionEverythingImplicit as projection on Source;
