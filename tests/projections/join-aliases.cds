/**
 * Compare alias allocation and reuse for two associations to the same entity.
 */
entity T { key id : Integer; amount : Integer; }
entity E { key id : Integer; a : Association to T; b : Association to T; total : Integer = a.amount + b.amount; }
entity P as projection on E { id, total };
