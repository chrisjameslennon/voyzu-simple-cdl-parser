/**
 * Compare CSN annotation normalization and FK generation under default and explicitly enabled database integrity. Case: @assert.integrity: 'RT'.
 */
entity T { key id : Integer; }
entity E { key id : Integer; @assert.integrity: 'RT' t : Association to T; }
