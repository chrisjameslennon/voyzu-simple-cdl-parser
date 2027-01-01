CREATE TABLE Authors (
  id INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(id)
);

CREATE TABLE Publishers (
  id INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(id)
);

CREATE TABLE Books (
  id INTEGER NOT NULL,
  author_id INTEGER,
  publisher_id INTEGER,
  PRIMARY KEY(id)
);
