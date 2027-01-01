/**
 * Compare CSN annotation normalization and FK generation under default and explicitly enabled database integrity. Case: @assert.integrity: true.
 */
entity T { key id : Integer; }
entity E { key id : Integer; @assert.integrity: true t : Association to T; }
