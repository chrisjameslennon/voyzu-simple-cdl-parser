CREATE TABLE "T" (
  "id" INTEGER NOT NULL,
  "amount" INTEGER,
  PRIMARY KEY("id")
);

CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "a_id" INTEGER,
  "b_id" INTEGER,
  PRIMARY KEY("id")
);

CREATE VIEW "P" AS SELECT
  "E_0"."id",
  "a_1"."amount" + "b_2"."amount" AS "total"
FROM (("E" AS "E_0" LEFT JOIN "T" AS "a_1" ON "E_0"."a_id" = "a_1"."id") LEFT JOIN "T" AS "b_2" ON "E_0"."b_id" = "b_2"."id");

ALTER TABLE "E"
ADD CONSTRAINT "c__E_a"
FOREIGN KEY("a_id")
REFERENCES "T"("id")
DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE "E"
ADD CONSTRAINT "c__E_b"
FOREIGN KEY("b_id")
REFERENCES "T"("id")
DEFERRABLE INITIALLY DEFERRED;
