CREATE TABLE Products (
  price DECIMAL(12, 2),
  targetPrice DECIMAL(12, 2),
  lessThan BOOLEAN GENERATED ALWAYS AS (price < targetPrice) STORED,
  greaterThan BOOLEAN GENERATED ALWAYS AS (price > targetPrice) STORED,
  lessThanOrEqual BOOLEAN GENERATED ALWAYS AS (price <= targetPrice) STORED,
  greaterThanOrEqual BOOLEAN GENERATED ALWAYS AS (price >= targetPrice) STORED,
  sqlEqual BOOLEAN GENERATED ALWAYS AS (price = targetPrice) STORED,
  bivalentEqual BOOLEAN GENERATED ALWAYS AS (price IS NOT DISTINCT FROM targetPrice) STORED,
  sqlNotEqual BOOLEAN GENERATED ALWAYS AS (price <> targetPrice) STORED,
  bivalentNotEqual BOOLEAN GENERATED ALWAYS AS (price IS DISTINCT FROM targetPrice) STORED
);
