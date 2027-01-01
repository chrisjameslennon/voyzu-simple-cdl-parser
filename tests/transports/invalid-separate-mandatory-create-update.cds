entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  @simplecdl.transport.mandatory.onCreate
  @simplecdl.transport.mandatory.onUpdate
  value: String(100);
}
