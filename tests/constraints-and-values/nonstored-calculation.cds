/**
 * Compare omission from the base table and expansion in the projection.
 */
entity E { key id : Integer; amount : Integer; doubled : Integer = amount * 2; }
entity P as projection on E { id, doubled };
