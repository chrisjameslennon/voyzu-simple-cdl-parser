/**
 * Compare CSN annotation normalization and FK generation under default and explicitly enabled database integrity. Case: @assert.integrity: false.
 */
entity T { key id : Integer; }
entity E { key id : Integer; @assert.integrity: false t : Association to T; }
