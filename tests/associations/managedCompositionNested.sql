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
  salesorders_ID INTEGER NOT NULL,
  shipmentNo INTEGER NOT NULL,
  PRIMARY KEY(salesorders_ID, shipmentNo)
);

CREATE TABLE SalesOrders_shipments_lines (
  shipments_salesorders_ID INTEGER NOT NULL,
  shipments_shipmentNo INTEGER NOT NULL,
  lineNo INTEGER NOT NULL,
  product_ID INTEGER,
  quantity INTEGER,
  PRIMARY KEY(shipments_salesorders_ID, shipments_shipmentNo, lineNo)
);

ALTER TABLE SalesOrders_shipments_lines
ADD CONSTRAINT c__SalesOrders_shipments_lines_product
FOREIGN KEY(product_ID)
REFERENCES Products(ID)
DEFERRABLE INITIALLY DEFERRED;
