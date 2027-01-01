CREATE TABLE CommentSource (
  name VARCHAR(255)
);

CREATE VIEW CommentProjection AS SELECT
  CommentSource_0.name
FROM CommentSource AS CommentSource_0;
