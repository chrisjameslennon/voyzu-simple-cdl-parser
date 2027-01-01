// managed association - many products to one product category

entity ProductCategories {
  key ID : Integer;
  name   : String;
}

entity Products {
  key ID : Integer;
  name   : String;

  category : Association to ProductCategories
    @assert.integrity: 'DB';
}
