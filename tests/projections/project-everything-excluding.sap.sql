CREATE TABLE Source (
  id INTEGER,
  name VARCHAR(255),
  internalField VARCHAR(255),
  creationDate TIMESTAMP
);

CREATE VIEW ProjectionExcluding AS SELECT
  Source_0.id,
  Source_0.name
FROM Source AS Source_0;
