// aspect with an array type element

type Tags : many String;

aspect Taggable {
  tags : Tags;
}

entity Product : Taggable {
  key id : Integer;
}
