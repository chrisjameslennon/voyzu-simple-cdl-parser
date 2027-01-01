CREATE TABLE Person (
  id INTEGER NOT NULL,
  requiredAtDatabase VARCHAR(255) NOT NULL,
  requiredOnInput VARCHAR(255),
  requiredAndNotNull VARCHAR(255) NOT NULL,
  PRIMARY KEY(id)
);
