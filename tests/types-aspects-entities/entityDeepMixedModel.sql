CREATE TABLE Customer (
  id INTEGER NOT NULL,
  code VARCHAR(45),
  name VARCHAR(255),
  address_street VARCHAR(255),
  address_city VARCHAR(255),
  tags TEXT,
  active BOOLEAN DEFAULT TRUE,
  PRIMARY KEY(id)
);
