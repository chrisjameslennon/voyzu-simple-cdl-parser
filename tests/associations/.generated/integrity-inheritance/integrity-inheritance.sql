CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  PRIMARY KEY("id")
);

CREATE TABLE "E_children" (
  "e_id" INTEGER NOT NULL,
  "n" INTEGER NOT NULL,
  PRIMARY KEY("e_id", "n")
);
