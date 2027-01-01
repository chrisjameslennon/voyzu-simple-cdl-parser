/**
 * Compare name, placement and column order of a named multi-column unique constraint.
 */
@assert.unique.pair: [b, a]
entity E { key id : Integer; a : Integer; b : Integer; }
