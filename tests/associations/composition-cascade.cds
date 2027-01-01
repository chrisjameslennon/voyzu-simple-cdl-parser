/**
 * With database integrity enabled, compare deletion action on a generated composition backlink.
 */
entity E { key id : Integer; @assert.integrity: true children : Composition of many { key n : Integer; }; }
