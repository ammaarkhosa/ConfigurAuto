# Checkout audit · 11 December 2026

The application root is ConfigurAuto/car-configurator. Neither it nor the outer desktop folder contains Git history, branch or remote. The outer package-lock is an empty stub. dist, node_modules, bytecode and private backend/.env are excluded. architecture.md is a historical brief.

React Router mounts CarsProvider around Garage (/), Configurator (/car/:id), Compare (/compare) and BuildRedirect (/build/:buildId). CarsContext replaces static JS data with the API catalogue, reverting on failure. Configurator initializes Zustand from URL options or a server build ID. OptionPanel checks fitment, PriceSidebar totals selections and SpecSheet applies overrides. The viewer clones GLTF scenes, shares materials and loads an external HDR. All three GLB paths are missing. Audio falls back from missing MP3s to Web Audio. Compare handles three base cars. ReviewForm exists but has no caller.

FastAPI injects a SQLAlchemy session per request. Cars relate to options, reviews and saved builds in PostgreSQL. Routes use Pydantic, hard fitment checks and selective SlowAPI limits. Media resolution queries SerpApi server-side, ranks images and caches provenance. There are no accounts, AI sessions, race modes or automated checks.

Windows, Node 24.19.0, Python 3.13.14. Isolated npm ci installed 153 packages. npm run build passed with normal filesystem access (1044 modules, 1418.38 kB main JS). Sandboxed esbuild could not traverse the project path. FastAPI imported with 12 routes including docs. Isolated SQLite seed failed compiling JSONB. Docker Desktop was stopped. Production data was untouched.

## Baseline file inventory

Path | Entry points or resource | Direct imports
---|---|---
.gitignore | .gitignore | —
architecture.md | architecture.md | @tailwindcss/vite, ./data/cars.js
backend/.env.example | .env.example | —
backend/app/config.py | Settings | pydantic_settings
backend/app/database.py | Base, get_db | sqlalchemy, sqlalchemy.orm, app.config
backend/app/limiter.py | limiter.py | slowapi, slowapi.util
backend/app/main.py | main.py | fastapi, fastapi.middleware.cors, slowapi, slowapi.errors, slowapi.middleware, app.config, app.limiter, app.routes
backend/app/models.py | CarRow, CarOptionRow, ReviewRow, SavedBuildRow | datetime, sqlalchemy, sqlalchemy.dialects.postgresql, sqlalchemy.orm, app.database
backend/app/routes.py | _normalize_id_list, _option_compatibility, _validate_build_selections, _generate_short_id, _load_car, _resolve_car_media_if_needed, health_check, list_cars, get_car, refresh_car_media, create_review, create_build, list_builds, get_build | fastapi, sqlalchemy.orm, app.database, app.limiter, app.models, app.schemas, app.services.car_service, app.services.review_validation, app.services.vehicle_media
backend/app/schemas.py | PartCompatibilitySchema, VehicleMediaSchema, CarOptionSchema, CarSpecsSchema, CarReviewSchema, CarOptionsByCategorySchema, CarSchema, ReviewCreateSchema, BuildCreateSchema, SavedBuildSchema, BuildCreateResponseSchema | typing, pydantic
backend/app/services/car_service.py | _option_row_to_schema, _media_to_schema, car_row_to_schema | app.models, app.schemas
backend/app/services/review_validation.py | contains_profanity, contains_url, validate_review_content | —
backend/app/services/vehicle_media.py | _normalize, _tokens, _contains_phrase, _model_tokens, _candidate_text, _contains_wrong_make, _variant_in_text, _requested_variant, _url_variant_conflict, _title_variant_conflict, build_vehicle_search_query, _score_candidate, _search_serpapi, resolve_vehicle_media, is_media_cache_fresh | __future__, datetime, urllib.error, urllib.parse, urllib.request, app.config
backend/app/services/__init__.py | __init__.py | —
backend/app/__init__.py | __init__.py | —
backend/requirements.txt | requirements.txt | —
backend/scripts/seed.py | load_seed_data, upsert_car, main | __future__, pathlib, sqlalchemy.orm, app.database, app.models
backend/seed_data/cars.json | cars.json | —
backend/sql/migrations_002_compatibility_rules.sql | migrations_002_compatibility_rules.sql | —
backend/sql/migrations_003_vehicle_media.sql | migrations_003_vehicle_media.sql | —
backend/sql/schema.sql | schema.sql | —
docker-compose.yml | docker-compose.yml | —
index.html | index.html | —
package-lock.json | package-lock.json | —
package.json | package.json | —
public/models/.gitkeep | .gitkeep | —
public/sounds/.gitkeep | .gitkeep | —
public/vite.svg | vite.svg | —
render.yaml | render.yaml | —
src/api/carsApi.js | fetchAllCars, fetchCarById, refreshCarMedia, submitReview, saveBuild, fetchSavedBuilds, fetchSavedBuild | ./config
src/api/config.js | API_BASE_URL, isApiEnabled, getFrontendOrigin | —
src/App.jsx | App | react-router-dom
src/components/AnimatedNumber.jsx | AnimatedNumber | react, framer-motion
src/components/CarViewer.jsx | ModelErrorBoundary, CarViewer | react, @react-three/fiber, @react-three/drei, @react-three/postprocessing, three, ../store/configStore, ../utils/optionCompatibility
src/components/ComparePanel.jsx | ComparePanel | react, ../context/CarsContext.jsx, ../store/configStore, ./AnimatedNumber
src/components/EngineSoundButton.jsx | EngineSoundButton | react, ../utils/engineSound
src/components/OptionPanel.jsx | OptionPanel | ../utils/optionCompatibility.js
src/components/PriceSidebar.jsx | PriceSidebar | ../utils/optionCompatibility.js
src/components/ReviewForm.jsx | ReviewForm | react, ../api/carsApi, ../api/config
src/components/ReviewList.jsx | ReviewList | ./StarRating
src/components/SpecSheet.jsx | SpecSheet | ./AnimatedNumber
src/components/StarRating.jsx | StarRating | —
src/context/CarsContext.jsx | CarsProvider, useCarsCatalog, useCar | react, ../api/carsApi, ../api/config, ../data/cars
src/data/cars.js | cars | —
src/data/carTypes.js | OPTION_CATEGORY_LABELS | —
src/index.css | index.css | —
src/main.jsx | main.jsx | react, react-dom/client, react-router-dom, ./App.jsx, ./pages/Garage.jsx, ./pages/Configurator.jsx, ./pages/Compare.jsx, ./context/CarsContext.jsx, ./pages/BuildRedirect.jsx
src/pages/BuildRedirect.jsx | BuildRedirect | react, react-router-dom, ../api/carsApi, ../api/config, ../utils/configuredBuild
src/pages/Compare.jsx | Compare | ../components/ComparePanel
src/pages/Configurator.jsx | Configurator | react-router-dom, react, ../context/CarsContext.jsx, ../store/configStore, ../utils/buildShare, ../utils/configuredBuild, ../api/carsApi, ../api/config, ../utils/effectiveSpecs, ../components/CarViewer, ../components/OptionPanel, ../components/PriceSidebar, ../components/SpecSheet, ../components/ReviewList, ../components/EngineSoundButton
src/pages/Garage.jsx | Garage | react, react-router-dom, ../api/carsApi, ../api/config, ../context/CarsContext.jsx, ../utils/buildShare, ../utils/configuredBuild
src/store/configStore.js | useConfigStore | zustand, ../utils/optionCompatibility.js
src/utils/buildShare.js | encodeBuildPayload, decodeBuildPayload, buildShareUrl | ./configuredBuild.js
src/utils/configuredBuild.js | normalizeBuildSelections, normalizeConfiguredBuild, normalizeSharedBuild | ./optionCompatibility.js
src/utils/effectiveSpecs.js | getEffectiveSpecs | ./optionCompatibility.js
src/utils/engineSound.js | playEngineSound, stopEngineSound, getEngineSoundPlaying, disposeEngineSound | —
src/utils/optionCompatibility.js | OPTION_CATEGORIES, COMPATIBILITY_REASON_CODES, createEmptySelections, findOptionInCategory, findOptionById, findCategoryForOptionId, getOptionAvailability, isCompatibleOption, getSelectionConflicts, getActiveSelectionConflict, buildDefaultSelections, mergeBuildSelections, computeConfiguredPrice, buildSelectedItemsList | ./partFitment.js
src/utils/partFitment.js | normalizeIdList, getPartFitmentProfile, getVehicleInterfaces, getInstalledInterfaces, validateRequiredInterfaces, getPartDependencies, getPartProvidedInterfaces, describePartFitment | —
vite.config.js | vite.config.js | vite, @vitejs/plugin-react, @tailwindcss/vite
