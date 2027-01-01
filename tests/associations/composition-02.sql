CREATE TABLE Countries (
  code VARCHAR(3) NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(code)
);

CREATE TABLE Customers (
  ID INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(ID)
);

CREATE TABLE CustomerAddresses (
  ID INTEGER NOT NULL,
  customer_ID INTEGER,
  street VARCHAR(255),
  city VARCHAR(255),
  country_code VARCHAR(3),
  PRIMARY KEY(ID)
);

ALTER TABLE CustomerAddresses
ADD CONSTRAINT c__CustomerAddresses_customer
FOREIGN KEY(customer_ID)
REFERENCES Customers(ID)
ON DELETE CASCADE
DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE CustomerAddresses
ADD CONSTRAINT c__CustomerAddresses_country
FOREIGN KEY(country_code)
REFERENCES Countries(code)
DEFERRABLE INITIALLY DEFERRED;
