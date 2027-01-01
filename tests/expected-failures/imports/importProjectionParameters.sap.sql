CREATE TABLE Source (
  id INTEGER,
  name VARCHAR(255),
  internalField VARCHAR(255),
  creationDate TIMESTAMP
);

CREATE VIEW ProjectionNamedElements AS SELECT
  Source_0.id,
  Source_0.name
FROM Source AS Source_0;

CREATE VIEW ImportedProjectionService_Summaries AS SELECT
  Summary_0.id,
  Summary_0.name
FROM ProjectionNamedElements AS Summary_0;
