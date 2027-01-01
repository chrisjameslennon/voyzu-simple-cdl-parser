// SAP CDL array literal example: [ 1, 'two', {three:4} ]
//
// This intentionally puts the literal in a `default` position to parallel the
// scalar fixtures. Current CDS explicitly rejects defaults for arrays, so this
// is a NEGATIVE fixture: compilation is expected to fail rather than emit CSN.

type literalArrayWillErrorBase : many String;
type literalArrayWillError : literalArrayWillErrorBase default [ 1, 'two', {three:4} ];
