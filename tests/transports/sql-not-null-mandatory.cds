// Required on create/update, but transport null is still allowed.
entity Example {
  @simplecdl.persistence.identity: true
  key id: Integer;
  @simplecdl.transport.mandatory.onCreateAndUpdate
  value: String(100) not null;
}
