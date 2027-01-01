// Use an imported entity projection and imported projection types as service parameters.
using { ProjectionNamedElements as Summary } from '../../projections/project-named-elements';
using { ProductSummary, ProductWithoutID } from '../services/projectionParameters';

service ImportedProjectionService {
  entity Summaries as projection on Summary;
  action submitSummary(summary : Summaries);
  action createProduct(product : ProductWithoutID);
  function validateProduct(product : ProductSummary) returns Boolean;
}
