-- One-off: sets the team and brands for the people who already have accounts. Roles need nothing here: 0012 made
-- everyone an Editor and Jamaal an Admin, which matches the list this came from.
--
-- Matches on email (any case). Anyone in the list without an account yet is skipped, and anyone not in the list is
-- left alone. Safe to run more than once: it sets the same values again and never removes a brand.

WITH people (email, team, brands) AS (
  VALUES
  ('jacee.lightcap@spencergifts.com', 'Category', ARRAY['spencers']::text[]),
  ('maddie.kelly@spencergifts.com', 'Category', ARRAY['spirit']::text[]),
  ('jamaal.williams@spencergifts.com', 'UX', ARRAY['spencers', 'spirit']::text[]),
  ('jared.bauta@spencergifts.com', 'UX', ARRAY['spencers', 'spirit']::text[]),
  ('yevgeniy.levich@spencergifts.com', 'SEO', ARRAY['spencers', 'spirit']::text[]),
  ('bill.mangan@spencergifts.com', 'UX', ARRAY['spencers', 'spirit']::text[]),
  ('kelsey.marini@spencergifts.com', 'Category', ARRAY['spirit']::text[]),
  ('missy.stranahan@spirithalloween.com', 'Content', ARRAY['spencers', 'spirit']::text[]),
  ('ailish.bradley@spirithalloween.com', 'Category', ARRAY['spirit']::text[]),
  ('kayla.kwok@spencergifts.com', 'SEO', ARRAY['spencers', 'spirit']::text[]),
  ('chelsea.merker@spencergifts.com', 'Category', ARRAY['spencers']::text[]),
  ('jen.giordano@spencergifts.com', 'Creative', ARRAY['spencers']::text[]),
  ('samantha.osborn@spencergifts.com', 'Category', ARRAY['spencers']::text[]),
  ('brandon.cintron@spencergifts.com', 'Content', ARRAY['spencers', 'spirit']::text[]),
  ('dominique.dinardo@spencergifts.com', 'Category', ARRAY['spencers']::text[])
),
matched AS (
  SELECT u.id, p.team, p.brands
  FROM people p
  JOIN "user" u ON lower(u.email) = lower(p.email)
),
profiles AS (
  INSERT INTO user_profiles (user_id, team)
  SELECT id, team FROM matched
  ON CONFLICT (user_id) DO UPDATE SET team = EXCLUDED.team, updated_at = now()
  RETURNING user_id
)
INSERT INTO user_brands (user_id, brand)
SELECT m.id, b
FROM matched m, unnest(m.brands) AS b
ON CONFLICT DO NOTHING;

-- Check afterwards: everyone in the list should show a team, and the brands should match.
-- SELECT u.email, u.role, p.team, array_agg(b.brand ORDER BY b.brand) AS brands
-- FROM "user" u
-- LEFT JOIN user_profiles p ON p.user_id = u.id
-- LEFT JOIN user_brands b ON b.user_id = u.id
-- GROUP BY u.email, u.role, p.team
-- ORDER BY u.email;
