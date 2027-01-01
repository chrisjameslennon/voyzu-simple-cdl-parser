// Pass { docComment: true } to @sap/cds-compiler.compileSources() to retain
// doc comments as `doc` properties in the compiled CSN output.

/** This is a doc comment. It must appear in CSN as the doc property. */
type commentDoc : String default 'hello';
