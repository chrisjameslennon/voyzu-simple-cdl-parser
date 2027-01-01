entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  @simplecdl.transport.mandatory.onUpdate
  @simplecdl.transport.deny.update
  value: String(100);
}
