// Pass { docComment: true } to @sap/cds-compiler.compileSources() to retain
// doc comments as `doc` properties in the compiled CSN output.

/** Name type documentation. */
type CommentName : String;

/** Aspect documentation. */
aspect CommentAspect {
  /** Name documentation. */
  name : CommentName;
}

entity CommentSource : CommentAspect {}
entity CommentInherited : CommentSource {}
