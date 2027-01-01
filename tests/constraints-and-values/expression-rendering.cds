/**
 * Compare arithmetic parentheses, operator casing and precedence.
 */
entity E { key id : Integer; a : Integer; b : Integer; result : Integer = (a + b) * 2 stored; }
