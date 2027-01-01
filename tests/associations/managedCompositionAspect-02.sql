CREATE TABLE Products (
  ID INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(ID)
);

CREATE TABLE SalesOrders (
  ID INTEGER NOT NULL,
  orderDate DATE,
  PRIMARY KEY(ID)
);

CREATE TABLE SalesOrders_lines (
  salesorders_ID INTEGER NOT NULL,
  lineNo INTEGER NOT NULL,
  product_ID INTEGER,
  quantity INTEGER,
  unitPrice DECIMAL(12, 2),
  PRIMARY KEY(salesorders_ID, lineNo)
);

ALTER TABLE SalesOrders_lines
ADD CONSTRAINT c__SalesOrders_lines_product
FOREIGN KEY(product_ID)
REFERENCES Products(ID)
DEFERRABLE INITIALLY DEFERRED;
