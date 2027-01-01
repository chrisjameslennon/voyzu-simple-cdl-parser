CREATE TABLE "T" (
  "id_a" INTEGER NOT NULL,
  "id_b" VARCHAR(2) NOT NULL,
  PRIMARY KEY("id_a", "id_b")
);

CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "t_id_a" INTEGER,
  "t_id_b" VARCHAR(2),
  PRIMARY KEY("id")
);

ALTER TABLE "E"
ADD CONSTRAINT "c__E_t"
FOREIGN KEY("t_id_a", "t_id_b")
REFERENCES "T"("id_a", "id_b")
DEFERRABLE INITIALLY DEFERRED;
