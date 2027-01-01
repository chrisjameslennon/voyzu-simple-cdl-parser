// ternary expression
// concise alternative to a simple case expression

entity Products {
  price : Double;

  priceBand : String =
    price > 100 ? 'HIGH' : 'STANDARD' stored;
}