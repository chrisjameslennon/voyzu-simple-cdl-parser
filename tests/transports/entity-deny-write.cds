@simplecdl.transport.deny.write
entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  value: String(100);
}
