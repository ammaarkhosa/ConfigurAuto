-- ConfigurAuto vehicle media resolver.
-- Adds persistent media/provenance storage to existing databases.

ALTER TABLE cars
ADD COLUMN IF NOT EXISTS media JSONB;

COMMENT ON COLUMN cars.media IS
  'Dynamically resolved vehicle media, source provenance, search query, confidence, and cache timestamp.';