# Baseline findings

| Priority | Owning symbol | Impact |
|---|---|---|
| Critical | backend/scripts/seed.py upsert_car | Deletes all reviews during reseed, including user submissions |
| High | routes.list_builds and Garage.loadSavedBuilds | Anonymous global collection presented as Your Builds |
| High | CarViewer.CarModel | Three missing GLBs and shared mutable paint materials |
| High | Configurator.handleSaveBuild | Offline save unavailable, ReviewForm disconnected |
| Medium | src/data/cars.js and backend/seed_data/cars.json | Duplicated catalogue with differing image URLs |
| Medium | ComparePanel empty branch | Removing last vehicle removes the add control |
| Medium | engineSound.tryPlaySample | Missing MP3 fetch and overlapping asynchronous playback |
| Medium | carsApi.fetchAllCars | A catalogue read can trigger multiple external media queries |
| Medium | configStore.selectOption | Candidate-only checks can invalidate another part's prerequisites |
| Missing | main.jsx and app/routes.py | No presenter, locations, race, CI, test or release workflow |

Older initForCar/clearCar and PriceSidebar/OptionPanel wiring findings are obsolete. All functions and required props are present. Three vehicles, absent model/audio files, and outdated roadmap status were confirmed.
