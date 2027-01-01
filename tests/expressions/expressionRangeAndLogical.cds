// range and logical expressions
// between, and, or and grouping

entity Products {
  price    : Double;
  quantity : Integer;
  active   : Boolean;

  midPrice : Boolean =
    price between 50 and 100 stored;

  available : Boolean =
    active = true and quantity > 0 stored;

  featured : Boolean =
    (price > 100 and active = true)
    or quantity > 50 stored;
}
