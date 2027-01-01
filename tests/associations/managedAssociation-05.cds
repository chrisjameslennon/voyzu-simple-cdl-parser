// managed association - shared list values - many option values to one option list

entity OptionLists {
  key ID : Integer;
  name   : String;
}

entity OptionValues {
  key ID : Integer;
  code   : String;
  label  : String;

  optionList : Association to OptionLists
    @assert.integrity: 'DB';
}
