CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "status" VARCHAR(8) DEFAULT 'O' CHECK ("status" IN ('O', 'C')),
  PRIMARY KEY("id")
);
