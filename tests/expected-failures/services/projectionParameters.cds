// projection types used as service parameters

type Product {
  ID    : Integer;
  code  : String(45);
  name  : String;
  price : Decimal(12,2);
}

type ProductAll
  : projection on Product;

type ProductSummary
  : projection on Product {
    ID,
    code,
    name
  };

type ProductWithoutID
  : projection on Product {
    *
  } excluding {
    ID
  };

service ProductService {

  action createProduct(
    product : ProductWithoutID
  );

  action updateProduct(
    product : ProductSummary
  );

  function validateProduct(
    product : ProductAll
  ) returns Boolean;
}