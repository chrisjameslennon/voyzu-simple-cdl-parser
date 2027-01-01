/**
 * Compare generated column syntax for a stored arithmetic calculation.
 */
entity E { key id : Integer; amount : Integer; doubled : Integer = amount * 2 stored; }
