/**
 * Compare CSN and SQL rendering of the $now default.
 */
entity E { key id : Integer; created : Timestamp default $now; }
