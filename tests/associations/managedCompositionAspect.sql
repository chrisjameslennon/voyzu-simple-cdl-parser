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

CREATE TABLE Customers_addresses (
  customers_ID INTEGER NOT NULL,
  addressNo INTEGER NOT NULL,
  street VARCHAR(255),
  city VARCHAR(255),
  country_code VARCHAR(3),
  PRIMARY KEY(customers_ID, addressNo)
);

ALTER TABLE Customers_addresses
ADD CONSTRAINT c__Customers_addresses_country
FOREIGN KEY(country_code)
REFERENCES Countries(code)
DEFERRABLE INITIALLY DEFERRED;
