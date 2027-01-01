CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "a" INTEGER,
  "b" INTEGER,
  PRIMARY KEY("id")
);

CREATE VIEW "P" AS SELECT
  "E_0"."b",
  "E_0"."id",
  "E_0"."a"
FROM "E" AS "E_0";
