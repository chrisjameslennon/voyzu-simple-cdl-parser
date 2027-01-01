// managed association - shared list - many custom fields to one option list

entity OptionLists {
  key ID : Integer;
  name   : String;
}

entity CustomFields {
  key ID : Integer;
  name   : String;

  optionList : Association to OptionLists
    @assert.integrity: 'DB';
}
