CREATE TABLE Customer (
  tags TEXT,
  id INTEGER NOT NULL,
  status VARCHAR(255) DEFAULT 'active',
  PRIMARY KEY(id)
);
