// Import named artifacts from a namespace and propagate validation from another file.
using {
  voyzu.identity.Identified,
  voyzu.identity.Coded,
  voyzu.identity.User as IdentityUser
} from '../types-aspects-entities/namespace-aspect-mixed';
using { Percentage } from '../validation/validation-named-type-range';

entity UserDiscounts : Identified, Coded {
  discount : Percentage;
  @assert.integrity: 'DB'
  user : Association to IdentityUser;
}
