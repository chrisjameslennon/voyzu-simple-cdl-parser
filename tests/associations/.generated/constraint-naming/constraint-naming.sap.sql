CREATE TABLE erp_Target (
  id INTEGER NOT NULL,
  PRIMARY KEY(id)
);

CREATE TABLE erp_Source (
  id INTEGER NOT NULL,
  target_id INTEGER,
  PRIMARY KEY(id)
);
