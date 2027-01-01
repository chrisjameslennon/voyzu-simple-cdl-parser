// Doc-comment propagation fixture.
//
// IMPORTANT: current SAP CDL behaviour is that doc comments are NOT propagated.
// Compile with docs enabled (`--docs` / `{ docs: true }`) so the source comments appear as `doc` in CSN.
// The projection is expected to inherit the shape, but not the source entity/element documentation.
/**
 * Documentation attached to CommentSource.
 */
entity CommentSource {
  /**
   * Documentation attached to CommentSource.name.
   */
  name : String;
}

// This ordinary line comment is discarded and never appears in CSN.
entity CommentProjection as projection on CommentSource;
