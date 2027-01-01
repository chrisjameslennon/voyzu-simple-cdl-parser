type Address {
  @simplecdl.transport.mandatory.onCreateAndUpdate
  @simplecdl.transport.deny.delete
  city: String(100);
  postcode: String(20);
}
entity Customer {
  @simplecdl.persistence.identity: true
  key id: Integer;
  @simplecdl.transport.mandatory.onCreateAndUpdate
  @simplecdl.transport.deny.delete
  address: Address;
}
