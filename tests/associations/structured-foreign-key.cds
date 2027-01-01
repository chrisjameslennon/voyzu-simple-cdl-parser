/**
 * Compare recursive flattening of a structured target key.
 */
entity T { key id : { a : Integer; b : String(2); }; }
entity E { key id : Integer; @assert.integrity: true t : Association to T; }
