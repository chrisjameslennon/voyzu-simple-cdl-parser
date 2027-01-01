CREATE TABLE Source (
  id INTEGER,
  name VARCHAR(255),
  internalField VARCHAR(255),
  creationDate TIMESTAMP
);

CREATE VIEW ProjectionEverythingExplicitStar AS SELECT
  Source_0.id,
  Source_0.name,
  Source_0.internalField,
  Source_0.creationDate
FROM Source AS Source_0;
