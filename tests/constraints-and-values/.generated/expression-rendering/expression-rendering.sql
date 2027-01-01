CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "a" INTEGER,
  "b" INTEGER,
  "result" INTEGER GENERATED ALWAYS AS (("a" + "b") * 2) STORED,
  PRIMARY KEY("id")
);
