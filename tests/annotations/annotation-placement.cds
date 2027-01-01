// Representative legal annotation placements.
@test.before: 'entity'
entity Foo @(test.inner: 'entity') {
  @test.before: 'element'
  name @(test.inner: 'element') : String @test.after: 'element';
}
