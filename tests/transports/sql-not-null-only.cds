// SQL NOT NULL does not imply transport presence or non-nullability.
entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  value: String(100) not null;
}
