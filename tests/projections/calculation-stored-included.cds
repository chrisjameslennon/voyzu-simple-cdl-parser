entity E { key id: Integer; a: Integer; b: Integer = a * 2 stored; }
entity P as projection on E { id, a, b };
