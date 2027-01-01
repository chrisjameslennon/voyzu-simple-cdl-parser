/**
 * Compare rendering of escaped strings, boolean, numeric exponent and null defaults.
 */
entity E { key id : Integer; text : String default 'it''s'; active : Boolean default true; amount : Double default 1.2e3; empty : String default null; }
