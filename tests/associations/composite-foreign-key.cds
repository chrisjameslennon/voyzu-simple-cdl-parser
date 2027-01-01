/**
 * Compare order, names and types of flattened columns and FK target columns.
 */
entity T { key a : Integer; key b : String(2); }
entity E { key id : Integer; @assert.integrity: true t : Association to T; }
