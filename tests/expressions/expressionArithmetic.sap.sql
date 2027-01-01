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
