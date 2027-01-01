entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  @simplecdl.transport.mandatory.onCreateAndUpdate
  @simplecdl.transport.deny.createAndUpdate
  value: String(100);
}
