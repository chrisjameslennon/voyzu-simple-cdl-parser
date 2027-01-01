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

CREATE TABLE Products (
  ID INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(ID)
);

CREATE TABLE PriceLists (
  ID INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(ID)
);

CREATE TABLE PriceListItems (
  product_ID INTEGER NOT NULL,
  priceList_ID INTEGER NOT NULL,
  price DECIMAL(12, 2),
  PRIMARY KEY(product_ID, priceList_ID)
);

CREATE TABLE SalesOrders (
  ID INTEGER NOT NULL,
  customer_ID INTEGER,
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

CREATE TABLE SalesOrders_lines (
  up__ID INTEGER NOT NULL,
  lineNo INTEGER NOT NULL,
  product_ID INTEGER,
  quantity INTEGER,
  unitPrice DECIMAL(12, 2),
  PRIMARY KEY(up__ID, lineNo)
);
