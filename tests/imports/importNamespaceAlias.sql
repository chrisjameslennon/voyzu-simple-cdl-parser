CREATE TABLE CustomerReferences (
  ID INTEGER NOT NULL,
  code VARCHAR(45),
  customer_id INTEGER,
  PRIMARY KEY(ID)
);

CREATE TABLE voyzu_customer_Customer (
  id INTEGER NOT NULL,
  code VARCHAR(45),
  PRIMARY KEY(id)
);

ALTER TABLE CustomerReferences
ADD CONSTRAINT c__CustomerReferences_customer
FOREIGN KEY(customer_id)
REFERENCES voyzu_customer_Customer(id)
DEFERRABLE INITIALLY DEFERRED;
