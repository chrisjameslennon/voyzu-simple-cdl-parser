// SAP CDL record literal example: { foo:'boo', bar:'car' }
//
// This intentionally tests the literal in a `default` position, matching the
// scalar fixtures. SAP CDS compiler 7.1.1 rejects record literal syntax in
// a default expression, so this is a
// NEGATIVE fixture: compilation is expected to fail rather than emit CSN.

type literalRecordWillFailShape {
  foo : String;
  bar : String;
}

type literalRecordWillFail : literalRecordWillFailShape default { foo:'boo', bar:'car' };
