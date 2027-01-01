/**
 * Compare whether selected columns preserve projection order rather than source order.
 */
entity E { key id : Integer; a : Integer; b : Integer; }
entity P as projection on E { b, id, a };
