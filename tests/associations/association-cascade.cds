/**
 * With database integrity enabled, compare deletion action on an ordinary association.
 */
entity T { key id : Integer; }
entity E { key id : Integer;  @assert.integrity: true t : Association to T; }
