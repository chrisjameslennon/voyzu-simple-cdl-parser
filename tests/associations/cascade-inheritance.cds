/**
 * Check whether the custom cascade annotation on a composition controls its generated backlink (SAP may ignore it).
 */
entity E { key id : Integer; @voyzu.persistence.cascadeDelete: false @assert.integrity: true children : Composition of many { key n : Integer; }; }
