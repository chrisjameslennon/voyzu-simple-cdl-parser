// A locally specified annotation overrides an inherited value.
@test.label: 'Base code'
type Code : String(45);

entity Customer {
  key id : Integer;

  @test.label: 'Customer code'
  code : Code;
}
