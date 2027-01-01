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
  up__ID INTEGER NOT NULL,
  lineNo INTEGER NOT NULL,
  product_ID INTEGER,
  quantity INTEGER,
  unitPrice DECIMAL(12, 2),
  PRIMARY KEY(up__ID, lineNo)
);
