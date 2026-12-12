-- ConfigurAuto compatibility domain migration.
--
-- These fields encode hard technical constraints only.
--
-- They must NOT be used for:
--   - recommendations
--   - price
--   - comfort
--   - aesthetics
--   - fuel economy
--   - performance preference
--   - manufacturer preferences

ALTER TABLE cars
  ADD COLUMN IF NOT EXISTS interface_ids
  JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE car_options
  ADD COLUMN IF NOT EXISTS compatibility
  JSONB;

ALTER TABLE car_options
  ADD COLUMN IF NOT EXISTS interface_ids
  JSONB NOT NULL DEFAULT '[]'::jsonb;