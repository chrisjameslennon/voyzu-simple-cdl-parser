// both mandatory and not null validation combinations

entity Person {
  key id : Integer;

  requiredAtDatabase : String not null;

  @mandatory
  requiredOnInput : String;

  @mandatory
  requiredAndNotNull : String not null;
}
