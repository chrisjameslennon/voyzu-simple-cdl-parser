CREATE TABLE Products (
  price DECIMAL(12, 2),
  quantity INTEGER,
  active BOOLEAN,
  midPrice BOOLEAN GENERATED ALWAYS AS (price BETWEEN 50 AND 100) STORED,
  available BOOLEAN GENERATED ALWAYS AS (active = TRUE AND quantity > 0) STORED,
  featured BOOLEAN GENERATED ALWAYS AS ((price > 100 AND active = TRUE) OR quantity > 50) STORED
);
