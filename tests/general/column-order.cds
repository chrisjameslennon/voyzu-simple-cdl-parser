/**
 * Compare declaration order and placement of flattened structured and association columns.
 */
entity T { key id : Integer; }
entity E { b : Integer; key id : Integer; s : { z : Integer; a : Integer; }; t : Association to T; a : Integer; }
