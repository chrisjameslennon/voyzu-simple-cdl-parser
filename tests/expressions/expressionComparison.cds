// comparison expressions
// < > <= >= plus trivalent = <> and bivalent == !=

entity Products {
  price       : Double;
  targetPrice : Double;

  lessThan           : Boolean = price < targetPrice stored;
  greaterThan        : Boolean = price > targetPrice stored;
  lessThanOrEqual    : Boolean = price <= targetPrice stored;
  greaterThanOrEqual : Boolean = price >= targetPrice stored;

  sqlEqual          : Boolean = price = targetPrice stored;
  bivalentEqual     : Boolean = price == targetPrice stored;

  sqlNotEqual       : Boolean = price <> targetPrice stored;
  bivalentNotEqual  : Boolean = price != targetPrice stored;
}