entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  @simplecdl.transport.deny.delete: 'yes'
  value: String(100);
}
