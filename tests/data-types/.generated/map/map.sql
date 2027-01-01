CREATE TABLE "E" (
  "id" INTEGER NOT NULL,
  "value" JSONB CHECK (jsonb_typeof("value") = 'object'),
  PRIMARY KEY("id")
);
