// more complex validation example

type Status : String enum {
  active;
  inactive;
}

@assert.format: '^[A-Z0-9-]+$'
type Code : String(45);

aspect Audited {
  @readonly
  createdAt : Timestamp;
}

entity Customer : Audited {
  key id : Integer;

  @mandatory
  code : Code;

  @mandatory
  name : String;

  @assert.range
  status : Status;

  @assert.range: [0, 100]
  discountPercentage : Double;
}
