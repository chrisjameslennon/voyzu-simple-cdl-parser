// an entity with a type element that has a default

type StatusCode : String default 'ACTIVE';

entity Customer {
  key id : Integer;
  status : StatusCode;
}
