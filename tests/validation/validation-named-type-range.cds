// range validation on a named scalar element

@assert.range: [0, 100]
type Percentage : Double;

entity Product {
  key id : Integer;
  discountPercentage : Percentage;
}
