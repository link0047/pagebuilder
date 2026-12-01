-- New accounts wait for an admin. Someone who signs up is a Viewer with status 'pending' until an admin approves
-- them on the Users page, which also sets their team and brands from what they asked for.
--
-- Only changes the default for accounts created from now on. Everyone who already has an account keeps the status
-- they have. Safe to run more than once.

ALTER TABLE "user" ALTER COLUMN status SET DEFAULT 'pending';
