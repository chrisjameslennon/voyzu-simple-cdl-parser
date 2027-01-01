// decimal validation range

entity Product {
  key id : Integer;

  @assert.range: [0, 999999.99]
  price : Decimal(12,2);
}
