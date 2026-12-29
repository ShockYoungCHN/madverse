-- Presence shares the existing seat lifetime. The dance deadline stays
-- fixed even when a later pose, wave or profile edit touches the seat.
ALTER TABLE room_members ADD COLUMN activity INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE room_members ADD COLUMN dance_until INTEGER;
