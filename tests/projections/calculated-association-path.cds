/**
 * Compare join type and ON condition when a projection selects a calculated association path.
 */
entity T { key id : Integer; amount : Integer; }
entity E { key id : Integer; t : Association to T; amount : Integer = t.amount + 1; }
entity P as projection on E { id, amount };
