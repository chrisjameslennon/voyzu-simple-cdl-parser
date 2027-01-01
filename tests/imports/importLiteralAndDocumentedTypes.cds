// Import types with defaults and documentation; compile with docComment: true.
using { literalString as TextWithDefault } from '../literals/literalString';
using { commentDoc as DocumentedText } from '../comments/sap-cdl-comment-fixtures/commentDoc';

entity ImportedTextValues {
  key ID : Integer;
  text : TextWithDefault;
  documentedText : DocumentedText;
}
