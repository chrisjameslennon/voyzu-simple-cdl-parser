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
  up__ID INTEGER NOT NULL,
  addressNo INTEGER NOT NULL,
  street VARCHAR(255),
  city VARCHAR(255),
  country_code VARCHAR(3),
  PRIMARY KEY(up__ID, addressNo)
);
