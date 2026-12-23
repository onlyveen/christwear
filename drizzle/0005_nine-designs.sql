-- Nine designs: men's and women's crop versions, plus the new Come and See.
-- Mannequin photo first, flat lay second. Existing designs keep their codes
-- (waitlist sign-ups refer to them); new ones are CW-005 to CW-009. Shop order
-- follows the photo folders p1-p9. Runs once.
INSERT INTO "products" ("id", "code", "slug", "name", "name_native", "collection", "price_paise", "compare_at_paise", "status", "ships_by", "sizes", "images", "story", "fabric", "position")
VALUES
  ('cw-004', 'CW-004', 'god-is-bigger-tee', 'God Is Bigger Crop Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', NULL,
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src": "/products/cw-004-mannequin.jpg", "alt": "Lilac God Is Bigger crop tee on a mannequin, with hand-drawn doodles"}, {"src": "/products/cw-004-flat.jpg", "alt": "Lilac God Is Bigger tee laid flat: God is so much bigger than, surrounded by doodles"}]'::jsonb,
   'God is so much bigger than your doubt, your fears, your past and your regrets. Hand-drawn doodles on soft lilac, in a cropped fit.', '', 1),
  ('cw-005', 'CW-005', 'signature-crop-tee', 'Signature Crop Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', NULL,
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src": "/products/cw-005-mannequin.jpg", "alt": "White Signature crop tee on a mannequin, with the blue The Christ Wear logo on the chest"}, {"src": "/products/cw-005-flat.jpg", "alt": "White Signature tee laid flat, with the small blue The Christ Wear logo on the chest"}]'::jsonb,
   'The Christ Wear heart logo, small on the chest of a clean white crop tee. Easy to wear every day, and a quiet way to say whose you are.', '', 2),
  ('cw-001', 'CW-001', 'signature-tee', 'Signature Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', NULL,
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src": "/products/cw-001-mannequin.jpg", "alt": "White Signature tee on a mannequin, with the blue The Christ Wear logo on the chest"}, {"src": "/products/cw-001-flat.jpg", "alt": "White Signature tee laid flat, with the small blue The Christ Wear logo on the chest"}]'::jsonb,
   'The Christ Wear heart logo, small on the chest of a clean white tee. Easy to wear every day, and a quiet way to say whose you are.', '', 3),
  ('cw-006', 'CW-006', 'shepherd-crop-tee', 'Shepherd Crop Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', NULL,
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src": "/products/cw-006-mannequin.jpg", "alt": "Black Shepherd crop tee on a mannequin, with The Lord is my Shepherd in gold beside a shepherd''s staff"}, {"src": "/products/cw-006-flat.jpg", "alt": "Black Shepherd tee laid flat, with the gold staff and lettering across the chest"}]'::jsonb,
   'Psalm 23:1. The Lord is my Shepherd, lettered in gold beside a shepherd''s staff, on a black crop tee.', '', 4),
  ('cw-003', 'CW-003', 'shepherd-tee', 'Shepherd Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', NULL,
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src": "/products/cw-003-mannequin.jpg", "alt": "Black Shepherd tee on a mannequin, with The Lord is my Shepherd in gold beside a shepherd''s staff"}, {"src": "/products/cw-003-flat.jpg", "alt": "Black Shepherd tee laid flat, with the gold staff and lettering across the chest"}]'::jsonb,
   'Psalm 23:1. The Lord is my Shepherd, lettered in gold beside a shepherd''s staff, on black.', '', 5),
  ('cw-002', 'CW-002', 'seek-him-first-tee', 'Seek Him First Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', NULL,
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src": "/products/cw-002-mannequin.jpg", "alt": "Cream Seek Him First tee on a mannequin, with the words lettered inside a red heart"}, {"src": "/products/cw-002-flat.jpg", "alt": "Cream Seek Him First tee laid flat, with the red heart lettering across the chest"}]'::jsonb,
   'Matthew 6:33, hand-lettered inside a bold red heart. A daily reminder of what comes first.', '', 6),
  ('cw-007', 'CW-007', 'seek-him-first-crop-tee', 'Seek Him First Crop Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', NULL,
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src": "/products/cw-007-mannequin.jpg", "alt": "Cream Seek Him First crop tee on a mannequin, with the words lettered inside a red heart"}, {"src": "/products/cw-007-flat.jpg", "alt": "Cream Seek Him First tee laid flat, with the red heart lettering across the chest"}]'::jsonb,
   'Matthew 6:33, hand-lettered inside a bold red heart, on a cream crop tee. A daily reminder of what comes first.', '', 7),
  ('cw-008', 'CW-008', 'come-and-see-tee', 'Come and See Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', NULL,
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src": "/products/cw-008-mannequin.jpg", "alt": "Black Come and See tee on a mannequin, with a swirl of fish above the words come and see"}, {"src": "/products/cw-008-flat.jpg", "alt": "Black Come and See tee laid flat, with a swirl of grey and teal fish above the words come and see"}]'::jsonb,
   'John 1:46. A school of fish swirls around two simple words: come and see. An open invitation, on black.', '', 8),
  ('cw-009', 'CW-009', 'come-and-see-crop-tee', 'Come and See Crop Tee.', NULL, 'launch-drop', 39900, 59900, 'preorder', NULL,
   '["S","M","L","XL","XXL"]'::jsonb,
   '[{"src": "/products/cw-009-mannequin.jpg", "alt": "Black Come and See crop tee on a mannequin, with a swirl of fish above the words come and see"}, {"src": "/products/cw-009-flat.jpg", "alt": "Black Come and See tee laid flat, with a swirl of grey and teal fish above the words come and see"}]'::jsonb,
   'John 1:46. A school of fish swirls around two simple words: come and see. An open invitation, on a black crop tee.', '', 9)
ON CONFLICT ("id") DO UPDATE SET
  "code" = excluded."code",
  "slug" = excluded."slug",
  "name" = excluded."name",
  "images" = excluded."images",
  "story" = excluded."story",
  "position" = excluded."position",
  "updated_at" = now();
--> statement-breakpoint
-- Stock for the five new designs, the same 20 each as the others. Existing rows are left alone.
INSERT INTO "inventory" ("sku", "product_id", "size", "on_hand")
VALUES
  ('cw-005-S', 'cw-005', 'S', 3), ('cw-005-M', 'cw-005', 'M', 6), ('cw-005-L', 'cw-005', 'L', 6), ('cw-005-XL', 'cw-005', 'XL', 4), ('cw-005-XXL', 'cw-005', 'XXL', 1),
  ('cw-006-S', 'cw-006', 'S', 3), ('cw-006-M', 'cw-006', 'M', 6), ('cw-006-L', 'cw-006', 'L', 6), ('cw-006-XL', 'cw-006', 'XL', 4), ('cw-006-XXL', 'cw-006', 'XXL', 1),
  ('cw-007-S', 'cw-007', 'S', 3), ('cw-007-M', 'cw-007', 'M', 6), ('cw-007-L', 'cw-007', 'L', 6), ('cw-007-XL', 'cw-007', 'XL', 4), ('cw-007-XXL', 'cw-007', 'XXL', 1),
  ('cw-008-S', 'cw-008', 'S', 3), ('cw-008-M', 'cw-008', 'M', 6), ('cw-008-L', 'cw-008', 'L', 6), ('cw-008-XL', 'cw-008', 'XL', 4), ('cw-008-XXL', 'cw-008', 'XXL', 1),
  ('cw-009-S', 'cw-009', 'S', 3), ('cw-009-M', 'cw-009', 'M', 6), ('cw-009-L', 'cw-009', 'L', 6), ('cw-009-XL', 'cw-009', 'XL', 4), ('cw-009-XXL', 'cw-009', 'XXL', 1)
ON CONFLICT ("sku") DO NOTHING;
