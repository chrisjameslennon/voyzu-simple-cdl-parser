CREATE TABLE Customer (
  id INTEGER NOT NULL,
  name VARCHAR(255),
  age INTEGER,
  notes VARCHAR(255),
  PRIMARY KEY(id)
);

CREATE VIEW CustomerSummary AS SELECT
  Customer_0.id,
  Customer_0.name,
  Customer_0.age
FROM Customer AS Customer_0;
