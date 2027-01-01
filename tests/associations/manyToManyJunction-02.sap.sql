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
