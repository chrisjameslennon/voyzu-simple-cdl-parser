entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  @simplecdl.transport.deny.create
  value: String(100);
}
