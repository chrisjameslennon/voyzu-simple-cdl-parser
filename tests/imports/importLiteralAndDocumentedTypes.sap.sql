CREATE TABLE ImportedTextValues (
  ID INTEGER NOT NULL,
  text VARCHAR(255) DEFAULT 'A string''s literal',
  documentedText VARCHAR(255) DEFAULT 'hello',
  PRIMARY KEY(ID)
);
