/**
 * With database integrity enabled, compare inline versus separate ALTER TABLE constraints.
 */
entity T { key id : Integer; }
entity E { key id : Integer;  @assert.integrity: true t : Association to T; }
