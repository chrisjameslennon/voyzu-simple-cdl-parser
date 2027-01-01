CREATE TABLE Customer (
  createdAt TIMESTAMP,
  id INTEGER NOT NULL,
  code VARCHAR(45),
  name VARCHAR(255),
  status VARCHAR(255),
  discountPercentage DECIMAL(5, 2),
  PRIMARY KEY(id)
);
