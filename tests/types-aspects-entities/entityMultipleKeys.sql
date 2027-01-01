CREATE TABLE Translation (
  entityId INTEGER NOT NULL,
  language VARCHAR(5) NOT NULL,
  text VARCHAR(255),
  PRIMARY KEY(entityId, language)
);
