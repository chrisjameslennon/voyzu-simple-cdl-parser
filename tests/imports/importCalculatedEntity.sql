CREATE TABLE OrderLines (
  quantity INTEGER,
  price DECIMAL(12, 2),
  discount DECIMAL(12, 2),
  multiply DECIMAL GENERATED ALWAYS AS (price * quantity) STORED,
  divide DECIMAL GENERATED ALWAYS AS (price / quantity) STORED,
  add DECIMAL GENERATED ALWAYS AS (price + discount) STORED,
  subtract DECIMAL GENERATED ALWAYS AS (price - discount) STORED,
  grouped DECIMAL GENERATED ALWAYS AS ((price - discount) * quantity) STORED
);

CREATE VIEW ImportedLineAmounts AS SELECT
  OrderLines_0.quantity,
  OrderLines_0.price,
  OrderLines_0.discount,
  OrderLines_0.multiply,
  OrderLines_0.grouped
FROM OrderLines AS OrderLines_0;
