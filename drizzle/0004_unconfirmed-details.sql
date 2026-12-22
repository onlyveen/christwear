-- Remove details that were never confirmed with the printer: the fabric line
-- and the "ships by 20 Jan" date. Both can be set per design in the admin.
UPDATE "products" SET "fabric" = '', "updated_at" = now() WHERE "fabric" = '200 GSM combed cotton, bio-washed, regular fit.';
--> statement-breakpoint
UPDATE "products" SET "ships_by" = NULL, "updated_at" = now() WHERE "ships_by" = '20 Jan';
