CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "amount" INTEGER,
  "doubled" INTEGER GENERATED ALWAYS AS ("amount" * 2) STORED,
  PRIMARY KEY("id")
);
