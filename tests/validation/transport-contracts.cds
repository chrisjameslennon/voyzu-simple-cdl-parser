entity Customer { key id: UUID; @simplecdl.transport.mandatory.onCreate name: String; @simplecdl.transport.deny.update code: String; @simplecdl.transport.deny.write auditCreated: Timestamp; }
