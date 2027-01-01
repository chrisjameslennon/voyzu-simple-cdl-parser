// entity with an array type element

type Tags : many String;

entity Product {
  key id : Integer;
  tags   : Tags;
}
