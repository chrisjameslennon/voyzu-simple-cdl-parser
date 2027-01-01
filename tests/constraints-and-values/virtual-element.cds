/**
 * Check whether a virtual field is excluded from persisted columns.
 */
entity E { key id : Integer; virtual transient : String; }
