CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "amount" INTEGER,
  PRIMARY KEY("id")
);

CREATE VIEW "P" AS SELECT
  "E_0"."id",
  "E_0"."amount" * 2 AS "doubled"
FROM "E" AS "E_0";
