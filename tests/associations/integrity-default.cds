/**
 * Compare CSN annotation normalization and FK generation under default and explicitly enabled database integrity. Case: no annotation.
 */
entity T { key id : Integer; }
entity E { key id : Integer;  t : Association to T; }
