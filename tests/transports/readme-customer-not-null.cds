/** A customer of the business. */
entity Customer {
  @simplecdl.persistence.identity: true
  key id: Integer;
  /** Customer name. */
  @simplecdl.transport.mandatory.onCreateAndUpdate
  @simplecdl.transport.deny.delete
  name: String(100) not null;
  /** Customer email address. */
  @simplecdl.transport.mandatory.onCreateAndUpdate
  @simplecdl.transport.deny.delete
  @simplecdl.transport.format: 'email'
  email: String(254) not null;
}
