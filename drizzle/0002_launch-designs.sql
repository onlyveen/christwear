-- The four launch designs. CW-001 and CW-002 were placeholders (Grace, Hope)
-- and are replaced in place, so their stock rows carry over. Runs once.
INSERT INTO "products" ("id", "code", "slug", "name", "name_native", "collection", "price_paise", "compare_at_paise", "status", "ships_by", "sizes", "images", "story", "fabric", "position")
VALUES
  ('cw-001', 'CW-001', 'signature-tee', 'Signature Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', '20 Jan',
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src":"/products/cw-001-1.jpg","alt":"White Signature tee on a mannequin, with the blue The Christ Wear logo on the chest"},{"src":"/products/cw-001-2.jpg","alt":"White Signature tee laid flat, with the small blue The Christ Wear logo on the left chest"}]'::jsonb,
   'The Christ Wear heart logo, small on the chest of a clean white tee. Easy to wear every day, and a quiet way to say whose you are.',
   '200 GSM combed cotton, bio-washed, regular fit.', 1),
  ('cw-002', 'CW-002', 'seek-him-first-tee', 'Seek Him First Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', '20 Jan',
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src":"/products/cw-002-1.jpg","alt":"Cream Seek Him First tee on a mannequin, with the words lettered inside a red heart"},{"src":"/products/cw-002-2.jpg","alt":"Cream Seek Him First tee laid flat, with the red heart lettering across the chest"}]'::jsonb,
   'Matthew 6:33, hand-lettered inside a bold red heart. A daily reminder of what comes first.',
   '200 GSM combed cotton, bio-washed, regular fit.', 2),
  ('cw-003', 'CW-003', 'shepherd-tee', 'Shepherd Tee.', 'యెహోవా నా కాపరి', 'launch-drop', 39900, 59900, 'preorder', '20 Jan',
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src":"/products/cw-003-1.jpg","alt":"Black Shepherd tee on a mannequin, with The Lord is my Shepherd in gold beside a shepherd''s staff"},{"src":"/products/cw-003-2.jpg","alt":"Black Shepherd tee laid flat, with the gold staff and lettering across the chest"}]'::jsonb,
   'Psalm 23:1. The Lord is my Shepherd, lettered in gold beside a shepherd''s staff, on black.',
   '200 GSM combed cotton, bio-washed, regular fit.', 3),
  ('cw-004', 'CW-004', 'god-is-bigger-tee', 'God Is Bigger Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', '20 Jan',
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src":"/products/cw-004-1.jpg","alt":"Lilac God is so much bigger than tee on a mannequin, with hand-drawn doodles"},{"src":"/products/cw-004-2.jpg","alt":"Lilac tee laid flat: God is so much bigger than, surrounded by your doubt, your fears, your past and your regrets"}]'::jsonb,
   'God is so much bigger than your doubt, your fears, your past and your regrets. Hand-drawn doodles on soft lilac.',
   '200 GSM combed cotton, bio-washed, regular fit.', 4)
ON CONFLICT ("id") DO UPDATE SET
  "code" = excluded."code",
  "slug" = excluded."slug",
  "name" = excluded."name",
  "name_native" = excluded."name_native",
  "collection" = excluded."collection",
  "price_paise" = excluded."price_paise",
  "compare_at_paise" = excluded."compare_at_paise",
  "status" = excluded."status",
  "ships_by" = excluded."ships_by",
  "sizes" = excluded."sizes",
  "images" = excluded."images",
  "story" = excluded."story",
  "fabric" = excluded."fabric",
  "position" = excluded."position",
  "updated_at" = now();
--> statement-breakpoint
-- Stock for the two new designs, the same 20 per design as the first two. Existing rows are left alone.
INSERT INTO "inventory" ("sku", "product_id", "size", "on_hand")
VALUES
  ('cw-001-S', 'cw-001', 'S', 3), ('cw-001-M', 'cw-001', 'M', 6), ('cw-001-L', 'cw-001', 'L', 6), ('cw-001-XL', 'cw-001', 'XL', 4), ('cw-001-XXL', 'cw-001', 'XXL', 1),
  ('cw-002-S', 'cw-002', 'S', 3), ('cw-002-M', 'cw-002', 'M', 6), ('cw-002-L', 'cw-002', 'L', 6), ('cw-002-XL', 'cw-002', 'XL', 4), ('cw-002-XXL', 'cw-002', 'XXL', 1),
  ('cw-003-S', 'cw-003', 'S', 3), ('cw-003-M', 'cw-003', 'M', 6), ('cw-003-L', 'cw-003', 'L', 6), ('cw-003-XL', 'cw-003', 'XL', 4), ('cw-003-XXL', 'cw-003', 'XXL', 1),
  ('cw-004-S', 'cw-004', 'S', 3), ('cw-004-M', 'cw-004', 'M', 6), ('cw-004-L', 'cw-004', 'L', 6), ('cw-004-XL', 'cw-004', 'XL', 4), ('cw-004-XXL', 'cw-004', 'XXL', 1)
ON CONFLICT ("sku") DO NOTHING;
