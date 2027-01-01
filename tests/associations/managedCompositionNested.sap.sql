CREATE TABLE Products (
  ID INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(ID)
);

CREATE TABLE SalesOrders (
  ID INTEGER NOT NULL,
  PRIMARY KEY(ID)
);

CREATE TABLE SalesOrders_shipments (
  up__ID INTEGER NOT NULL,
  shipmentNo INTEGER NOT NULL,
  PRIMARY KEY(up__ID, shipmentNo)
);

CREATE TABLE SalesOrders_shipments_lines (
  up__up__ID INTEGER NOT NULL,
  up__shipmentNo INTEGER NOT NULL,
  lineNo INTEGER NOT NULL,
  product_ID INTEGER,
  quantity INTEGER,
  PRIMARY KEY(up__up__ID, up__shipmentNo, lineNo)
);
