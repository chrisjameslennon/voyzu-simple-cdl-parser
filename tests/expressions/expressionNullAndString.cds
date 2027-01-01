// string and null expressions
// ||, is null, is not null, like, not like

entity Customers {
  firstName : String;
  lastName  : String;
  code      : String;

  fullName : String = firstName || ' ' || lastName stored;

  codeIsNull    : Boolean = code is null stored;
  codeIsNotNull : Boolean = code is not null stored;

  codeLike    : Boolean = code like 'VIP%' stored;
  codeNotLike : Boolean = code not like 'VIP%' stored;
}
