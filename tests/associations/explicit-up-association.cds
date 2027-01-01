entity Customer { key id: UUID; } entity Address { key id: UUID; up_: Association to Customer; }
