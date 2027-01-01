/**
 * Compare view statement ordering when a dependent view is declared before its source view.
 */
entity P2 as projection on P1 { id };
entity P1 as projection on E { id };
entity E { key id : Integer; }
