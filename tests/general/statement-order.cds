/**
 * Compare ordering of tables, views and FK statements, with database integrity explicitly enabled.
 */
entity P as projection on E { id };
entity E { key id : Integer; @assert.integrity: true t : Association to T; }
entity T { key id : Integer; }
