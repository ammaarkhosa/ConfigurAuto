# ConfigurAuto

Search 3,640 nameplates across 216 makes in the World catalogue. Explore 31,496 distinct powertrain records, select a model year and save builds in your browser garage. The featured Mustang GT, 911 GT3 and Corvette Z06 also have detailed price and option configurators.

World builds support two manufacturer-listed cross-car components for selected 2022–2026 Subaru BRZ and Toyota GR86 configurations. Choose a powertrain and year to check fit, or match a part already installed on a saved garage build. Application links accompany each part. An unlisted model can be entered as a personal vehicle, saved, shared and driven using owner-supplied figures.

Test drive a catalogue vehicle or garage build along one of 40 supplied circuit layouts, or draw a course by clicking the map or entering coordinates. The simulator follows the course at a capped cruise speed after an acceleration phase. Live map tiles require internet. Circuit geometry and low-resolution land outlines ship with the app. Open the current position in Google Maps from the drive screen.

Vehicle data is adapted from [vehicle-makes-models](https://github.com/gor3a/vehicle-makes-models) and autoevolution under ODbL 1.0. The adapted database and its license are in `public/world/`. The index and per-make files can be regenerated with `scripts/import_world.py <source-directory>` from the two upstream CSV files and LICENSE-DATA. Circuit layouts are by [Tomislav Bacinger](https://github.com/bacinger/f1-circuits) under MIT. Land outlines are from [Natural Earth](https://www.naturalearthdata.com/).

In **Test drive**, choose **Draw a course anywhere** to save a named route in this browser. Switching vehicles keeps your course and starts a fresh timed run. Your draft survives a refresh in the same tab. Import a GPX route or single-segment track, or export the selected circuit or custom course as a GPX file. Saved routes stay on this device.

## Run on Windows

Install Node.js 24 with npm and Python 3.13 with pip. The Windows setup uses the dependency constraints from release verification. From the extracted ConfigurAuto directory, run:

```powershell
.\setup.ps1
```

Start these commands in separate PowerShell windows:

```powershell
.\start-api.ps1
```

```powershell
.\start-web.ps1
```

Open http://127.0.0.1:5173. API documentation is at http://127.0.0.1:8000/docs. Setup installs dependencies and seeds a local backend/configurauto.db. The Windows scripts explicitly select the local SQLite database. To use PostgreSQL, configure DATABASE_URL and use the manual commands below.

## Manual setup

From the project root run `npm ci`, `python -m venv .venv`, and activate the environment. Run `python -m pip install -r backend/requirements.txt`. In backend, run `python -m scripts.migrate`, `python -m scripts.seed`, then `python -m uvicorn app.main:app --port 8000`. In a second terminal at the project root, set VITE_API_BASE_URL to http://127.0.0.1:8000 and run `npm run dev`. Frontend-only operation uses `npm run dev` with VITE_API_BASE_URL unset.

## Using the platform

- Change a paint or part to update the preview, sticker and price. An unsaved draft survives refresh in the same browser tab. Prices, tuning combinations and performance overrides are illustrative catalogue data.
- The lightweight car is procedural. Choose **Load detailed 3D** for the licensed 11.2 MiB Car Concept GLB. This shared studio model illustrates paint, camera and lighting for all three vehicles. Exact manufacturer geometry and model-specific wheel/interior changes require licensed mapped assets.
- **Save Build** keeps a copy in this browser. A connected API also creates a persistent share ID. **Share** makes the configuration available to anyone holding the link. Removing a garage entry removes its device membership. Previously shared links continue to resolve.
- The comparison table uses base specifications. The configurator sticker uses the active selections. Option availability, prices and performance should be checked with the manufacturer before a purchase.
- In **Studio**, prepare an English or Spanish draft for a touring or track review. The server rotates illustrative sets. You can read the transcript with the device voice. Offline mode supplies a sample script, and a configured server provider can generate commentary.
- **Competition** runs both cars under documented game assumptions. Reusing the seed reproduces both scores and the winner.

## Testing

`npm run lint`, `npm test` and `npm run build` run frontend checks. Install `backend/requirements-test.txt` in a fresh virtual environment and run `python -m playwright install chromium`. From the project root run `python scripts/verify.py` for the integrated suite. For PostgreSQL verification pass `--pg-bin PATH_TO_POSTGRES_BIN` as a non-root user. The script creates a disposable cluster and starts loopback servers. CHROMIUM_PATH optionally selects a compatible Chromium executable. Standalone backend tests run with `python -m pytest -q` in backend.

## Operations and troubleshooting

The frontend reads its API URL at Vite startup/build time. Restart Vite after changing it. A cross-origin deployment needs the frontend origin in CORS_ORIGINS and SPA fallback routing to index.html. If the API is down the catalogue and local garage remain usable. If WebGL fails, retry or use the lightweight mode. Initial dependency installation requires internet access. Configuration, data model, release results and asset credits are in [engineering documentation](docs/engineering/ARCHITECTURE.md).
