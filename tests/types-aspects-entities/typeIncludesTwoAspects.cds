// type composing two aspects

aspect Named {
  name : String;
}

aspect Coded {
  code : String;
}

type NamedCodedShape : Named, Coded {
  active : Boolean;
}
