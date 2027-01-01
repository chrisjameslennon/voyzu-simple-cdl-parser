entity Target { key a: Integer; key b: String(4); } entity Source { key id: Integer; target: Association to Target; }
