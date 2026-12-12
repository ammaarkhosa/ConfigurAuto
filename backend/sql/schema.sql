-- ConfigurAuto PostgreSQL schema
-- Supabase-compatible.

CREATE TABLE IF NOT EXISTS cars (
  id VARCHAR(64) PRIMARY KEY,

  make VARCHAR(128) NOT NULL,

  model VARCHAR(128) NOT NULL,

  year INTEGER NOT NULL,

  body_style VARCHAR(64) NOT NULL,

  base_price INTEGER NOT NULL,

  model_path VARCHAR(255) NOT NULL,

  paint_material_name VARCHAR(128) NOT NULL,

  -- Physical interfaces supplied by the base vehicle.
  interface_ids JSONB NOT NULL DEFAULT '[]'::jsonb,

  thumbnail TEXT NOT NULL,

  -- Dynamically resolved vehicle media and provenance.
  media JSONB,

  specs JSONB NOT NULL,

  engine_sound_category VARCHAR(32) NOT NULL,

  compare_with JSONB NOT NULL DEFAULT '[]'::jsonb
);


CREATE TABLE IF NOT EXISTS car_options (
  id VARCHAR(128) PRIMARY KEY,

  car_id VARCHAR(64) NOT NULL
    REFERENCES cars(id)
    ON DELETE CASCADE,

  category VARCHAR(32) NOT NULL,

  name VARCHAR(255) NOT NULL,

  price_add INTEGER NOT NULL DEFAULT 0,

  hex VARCHAR(16),

  -- Legacy compatibility field.
  incompatible_with JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- Structured technical compatibility rules.
  compatibility JSONB,

  -- Physical interfaces supplied by this part.
  interface_ids JSONB NOT NULL DEFAULT '[]'::jsonb,

  horsepower_override INTEGER,

  torque_override VARCHAR(32),

  zero_to_sixty_override DOUBLE PRECISION,

  top_speed_override VARCHAR(32)
);


CREATE INDEX IF NOT EXISTS
  idx_car_options_car_id
ON car_options(car_id);


CREATE INDEX IF NOT EXISTS
  idx_car_options_category
ON car_options(category);


CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,

  car_id VARCHAR(64) NOT NULL
    REFERENCES cars(id)
    ON DELETE CASCADE,

  author VARCHAR(60) NOT NULL,

  rating DOUBLE PRECISION NOT NULL,

  summary VARCHAR(500) NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE INDEX IF NOT EXISTS
  idx_reviews_car_id
ON reviews(car_id);


CREATE TABLE IF NOT EXISTS saved_builds (
  id VARCHAR(12) PRIMARY KEY,

  car_id VARCHAR(64) NOT NULL
    REFERENCES cars(id)
    ON DELETE CASCADE,

  selected_options JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE INDEX IF NOT EXISTS
  idx_saved_builds_car_id
ON saved_builds(car_id);