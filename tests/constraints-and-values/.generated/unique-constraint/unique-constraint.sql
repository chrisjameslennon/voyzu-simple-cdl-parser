CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "a" INTEGER,
  "b" INTEGER,
  PRIMARY KEY("id"),
  CONSTRAINT "E_pair" UNIQUE ("b", "a")
);
