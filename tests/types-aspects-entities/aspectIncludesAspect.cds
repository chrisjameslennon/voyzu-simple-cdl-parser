// an aspect that includes ("inherits") another aspect

aspect Identified {
  key id : Integer;
}

aspect Named {
  name : String;
}

aspect Primary : Identified, Named {
}
