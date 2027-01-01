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
  customers_ID INTEGER NOT NULL,
  addressNo INTEGER NOT NULL,
  street VARCHAR(255),
  city VARCHAR(255),
  country_code VARCHAR(3),
  PRIMARY KEY(customers_ID, addressNo)
);

CREATE TABLE SalesOrders_lines (
  salesorders_ID INTEGER NOT NULL,
  lineNo INTEGER NOT NULL,
  product_ID INTEGER,
  quantity INTEGER,
  unitPrice DECIMAL(12, 2),
  PRIMARY KEY(salesorders_ID, lineNo)
);

ALTER TABLE PriceListItems
ADD CONSTRAINT c__PriceListItems_product
FOREIGN KEY(product_ID)
REFERENCES Products(ID)
DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE PriceListItems
ADD CONSTRAINT c__PriceListItems_priceList
FOREIGN KEY(priceList_ID)
REFERENCES PriceLists(ID)
DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE SalesOrders
ADD CONSTRAINT c__SalesOrders_customer
FOREIGN KEY(customer_ID)
REFERENCES Customers(ID)
DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE Customers_addresses
ADD CONSTRAINT c__Customers_addresses_country
FOREIGN KEY(country_code)
REFERENCES Countries(code)
DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE SalesOrders_lines
ADD CONSTRAINT c__SalesOrders_lines_product
FOREIGN KEY(product_ID)
REFERENCES Products(ID)
DEFERRABLE INITIALLY DEFERRED;
