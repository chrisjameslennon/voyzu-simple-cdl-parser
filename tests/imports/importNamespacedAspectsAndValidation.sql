CREATE TABLE UserDiscounts (
  id INTEGER NOT NULL,
  code VARCHAR(45),
  discount DECIMAL(5, 2),
  user_id INTEGER,
  PRIMARY KEY(id)
);

CREATE TABLE voyzu_identity_User (
  id INTEGER NOT NULL,
  code VARCHAR(45),
  name VARCHAR(255),
  PRIMARY KEY(id)
);

CREATE TABLE Product (
  id INTEGER NOT NULL,
  discountPercentage DECIMAL(5, 2),
  PRIMARY KEY(id)
);

ALTER TABLE UserDiscounts
ADD CONSTRAINT c__UserDiscounts_user
FOREIGN KEY(user_id)
REFERENCES voyzu_identity_User(id)
DEFERRABLE INITIALLY DEFERRED;
