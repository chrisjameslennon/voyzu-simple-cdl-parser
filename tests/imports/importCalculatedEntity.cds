// Project imported calculated elements and their referenced source fields.
using { OrderLines } from '../expressions/expressionArithmetic';

entity ImportedLineAmounts as projection on OrderLines {
  quantity,
  price,
  discount,
  multiply,
  grouped
};
