// SAP CDL array literal from the Language Preliminaries / Literals section.
// An annotation provides a valid context for the array literal.
@value: [ 1, 'two', {three:4} ]
type literalArray : String; // gives the above annotation something to attach to
