/**
 * Compare CSN and SQL rendering of the current_timestamp default.
 */
entity E { key id : Integer; created : Timestamp default current_timestamp; }
