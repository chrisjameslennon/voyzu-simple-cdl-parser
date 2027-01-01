entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  @simplecdl.transport.deny.delete
  value: String(100);
}
