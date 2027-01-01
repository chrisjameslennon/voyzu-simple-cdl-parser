/**
 * With database integrity enabled, compare deferrability clauses and their ordering.
 */
entity T { key id : Integer; }
entity E { key id : Integer;  @assert.integrity: true t : Association to T; }
