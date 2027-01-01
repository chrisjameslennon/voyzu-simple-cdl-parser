// scalar literals
// true, false, null, numeric and string literal forms

entity LiteralExpressions {
  base : Integer;

  literalTrue            : Boolean = true stored;
  literalFalse           : Boolean = false stored;
  literalNull            : String = null stored;
  literalInteger         : Integer = 11 stored;
  literalDecimal         : Double = 2.4 stored;
  literalExponentInteger : Double = 1e3 stored;
  literalExponentSmall   : Double = 1.23e-11 stored;
  literalString          : String = 'A string' stored;
  literalEscapedString   : String = 'A string''s literal' stored;
  literalBacktickString  : String = `A string\n paragraph` stored;
}
