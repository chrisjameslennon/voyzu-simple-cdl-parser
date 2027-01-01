/**
 * Compare SQL rendering of bivalent inequality, including nullable operands.
 */
entity E { key id : Integer; a : Integer; b : Integer; different : Boolean = a != b stored; }
