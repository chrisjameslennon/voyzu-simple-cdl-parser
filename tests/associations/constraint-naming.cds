/**
 * With database integrity enabled, compare exact FK constraint name.
 */
namespace erp;
entity Target { key id : Integer; }
entity Source { key id : Integer; @assert.integrity: true target : Association to Target; }
