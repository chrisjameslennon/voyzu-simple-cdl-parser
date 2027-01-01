// Representative named annotation targets.

@test.target: 'type'
type Code : String(45);

@test.target: 'aspect'
aspect Named {
  @test.target: 'aspect-element'
  name : String;
}

@test.target: 'entity'
entity Customer : Named {
  key id : Integer;

  @test.target: 'entity-element'
  code : Code;

  status : String enum {
    open   @test.target: 'enum-value';
    closed @test.target: 'enum-value';
  };
}

@test.target: 'service'
service CustomerService {
  @test.target: 'action'
  action lookup(
    @test.target: 'parameter'
    code : Code
  ) returns String;
}
