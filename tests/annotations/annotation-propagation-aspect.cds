// Annotation propagation through an included aspect.
aspect Named {
  @test.label: 'Name'
  name : String;
}

entity Customer : Named {
  key id : Integer;
}
