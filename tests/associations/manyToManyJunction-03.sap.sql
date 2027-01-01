CREATE TABLE Customers (
  ID INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(ID)
);

CREATE TABLE PriceLists (
  ID INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(ID)
);

CREATE TABLE CustomerPriceLists (
  customer_ID INTEGER NOT NULL,
  priceList_ID INTEGER NOT NULL,
  priority INTEGER,
  PRIMARY KEY(customer_ID, priceList_ID)
);
