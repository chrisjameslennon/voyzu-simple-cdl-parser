entity E { key id: Integer; a: Integer; c: Integer; b: Integer = (a + c) * 2; }
entity P as projection on E { id, b, a, c };
entity Q as projection on E { id, b, a };
entity R as projection on E excluding { c };
entity S as projection on P { id, b, a };
entity T as projection on P { * };
