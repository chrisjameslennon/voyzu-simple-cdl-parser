@simplecdl.transport.deny.update
entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  value: String(100);
}
