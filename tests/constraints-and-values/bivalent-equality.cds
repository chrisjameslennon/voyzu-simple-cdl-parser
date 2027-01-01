/**
 * Compare SQL rendering of bivalent equality, including nullable operands.
 */
entity E { key id : Integer; a : Integer; b : Integer; same : Boolean = a == b stored; }
