// Import a namespace under an alias and reference its entity and scalar type.
using voyzu.customer as customer from '../types-aspects-entities/namespace-basic';

entity CustomerReferences {
  key ID : Integer;
  code : customer.Code;
  @assert.integrity: 'DB'
  customer : Association to customer.Customer;
}
