entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  @simplecdl.transport.mandatory.onCreateAndUpdate
  value: String(100);
}
