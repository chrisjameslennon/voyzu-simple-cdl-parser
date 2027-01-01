// Annotation propagation from a source entity and its elements
// into a simple supported projection.
@test.label: 'Customer'
entity Customer {
  key id : Integer;

  @test.label: 'Customer name'
  name : String;

  code : String(45);
}

entity CustomerSummary as projection on Customer {
  id,
  name,
  code
};
