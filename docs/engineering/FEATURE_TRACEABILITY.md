# Feature traceability

| User journey | Implementation and data contract | Verification |
|---|---|---|
| Find vehicles and compare up to three | Garage, CarsContext and ComparePanel share /cars and backend/seed_data/cars.json. Comparison uses base specs. | domain.test.js checks catalogue IDs. browser_smoke.py searches, combines filters, changes comparison size and forces API fallback. |
| Configure, price and share | configStore, optionCompatibility, partFitment, effectiveSpecs and buildShare. The API independently validates selectedOptions in app/routes.py. | Node tests cover reciprocal conflicts, price and specs. Chromium checks disabled controls, the sticker, tab reload, URL and server restore. |
| Preview paint and listen | CarViewer fits the Car Concept GLB and clones its exterior materials. The light preview and engine synthesis require no remote media. | Chromium checks a change on the loaded GLB material and selects rear view. Audio output quality requires listening on the target device. |
| Save and manage | garage.js owns device membership. /builds creates immutable share IDs. Garage offers rename, duplicate, remove and reopen. | Node checks deduplication, rename and remove. API and browser check persistence, private membership and old link format. |
| Read and submit reviews | ReviewList distinguishes samples. ReviewForm posts to /reviews. seed.py preserves user records. | test_api.py covers validation and repeat seed. Chromium submits and reads a review. |
| Studio and rotating sets | Studio and StudioStage use /studio. services/studio.py selects a location from recent history and generates sample/live scripts. Local photo palette influences the fictional presenter. | API tests cover non-repeat rotation, timeout fallback and injected provider success. Browser checks a configured build in Spanish and two distinct sets. |
| Drag and tug experiences | Competition passes base or garage specs to race.js. A seed produces both the displayed scores and animation. | Both modes tested for repeatability in Node and browser; unsupported inputs checked in Node. |
| Local and PostgreSQL setup | scripts/migrate.py, scripts/seed.py, Windows entry points and scripts/verify.py | SQLite API suite plus a fresh PostgreSQL cluster in each recorded release pass. |
| Deliver source | scripts/source_archive.py reads reviewed Git-tracked paths. GitHub release assets include the source and SHA-256. | See VERIFICATION_REPORT.md for recorded outcomes. |
