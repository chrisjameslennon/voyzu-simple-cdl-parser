/**
 * Check whether an integrity annotation on a composition controls its generated backlink.
 */
entity E { key id : Integer; @assert.integrity: false children : Composition of many { key n : Integer; }; }
