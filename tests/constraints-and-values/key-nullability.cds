/**
 * Compare implicit NOT NULL for key columns and explicit NOT NULL for other columns.
 */
entity E { key id : Integer; required : Integer not null; optional : Integer; }
