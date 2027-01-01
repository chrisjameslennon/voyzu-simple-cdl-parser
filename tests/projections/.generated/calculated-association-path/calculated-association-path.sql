CREATE TABLE "T" (
  "id" INTEGER NOT NULL,
  "amount" INTEGER,
  PRIMARY KEY("id")
);

CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "t_id" INTEGER,
  PRIMARY KEY("id")
);

CREATE VIEW "P" AS SELECT
  "E_0"."id",
  "t_1"."amount" + 1 AS "amount"
FROM ("E" AS "E_0" LEFT JOIN "T" AS "t_1" ON "E_0"."t_id" = "t_1"."id");

ALTER TABLE "E"
ADD CONSTRAINT "c__E_t"
FOREIGN KEY("t_id")
REFERENCES "T"("id")
DEFERRABLE INITIALLY DEFERRED;
