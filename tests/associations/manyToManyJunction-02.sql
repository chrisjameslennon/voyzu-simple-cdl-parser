CREATE TABLE Products (
  ID INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(ID)
);

CREATE TABLE Collections (
  ID INTEGER NOT NULL,
  name VARCHAR(255),
  PRIMARY KEY(ID)
);

CREATE TABLE ProductCollections (
  product_ID INTEGER NOT NULL,
  collection_ID INTEGER NOT NULL,
  PRIMARY KEY(product_ID, collection_ID)
);

ALTER TABLE ProductCollections
ADD CONSTRAINT c__ProductCollections_product
FOREIGN KEY(product_ID)
REFERENCES Products(ID)
DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE ProductCollections
ADD CONSTRAINT c__ProductCollections_collection
FOREIGN KEY(collection_ID)
REFERENCES Collections(ID)
DEFERRABLE INITIALLY DEFERRED;
