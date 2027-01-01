/**
 * Compare resolution of an enum default to an explicit underlying value.
 */
type Status : String(8) enum { open = 'O'; closed = 'C'; }
entity E { key id : Integer; status : Status default #open; }
