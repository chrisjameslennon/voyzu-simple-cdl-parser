// arithmetic expressions
// + - * / and grouping

entity OrderLines {
  quantity : Integer;
  price    : Double;
  discount : Double;

  multiply : Double = price * quantity stored;
  divide   : Double = price / quantity stored;
  add      : Double = price + discount stored;
  subtract : Double = price - discount stored;

  grouped : Double = (price - discount) * quantity stored;
}
