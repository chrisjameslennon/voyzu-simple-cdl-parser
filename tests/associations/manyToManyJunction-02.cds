// many-to-many - explicit junction entity
// junction entity contains only the two relationship keys

entity Products {
  key ID : Integer;
  name   : String;
}

entity Collections {
  key ID : Integer;
  name   : String;
}

entity ProductCollections {
  key product : Association to Products
    @assert.integrity: 'DB';

  key collection : Association to Collections
    @assert.integrity: 'DB';
}
