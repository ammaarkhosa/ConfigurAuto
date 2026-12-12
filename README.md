# ConfigurAuto

Configure the Ford Mustang GT, Porsche 911 GT3 and Chevrolet Corvette Z06. Choose paint and compatible parts, inspect price and performance estimates, save a build, and compare base vehicles. The review studio stages a fictional presenter in rotating locations. Competition simulates an eighth-mile drag race and a static tug-of-war.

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
- In **Studio**, create a Spanish or English track/touring review. The server selects the set and avoids recently used locations. An optional reference image personalizes a stylized character locally. Voice playback uses your browser’s installed voices. Offline mode uses a sample studio. A configured provider enables AI scripts.
- **Competition** runs both cars under documented game assumptions. Reusing the seed reproduces both scores and the winner.

## Testing

`npm run lint`, `npm test` and `npm run build` run frontend checks. Install `backend/requirements-test.txt` in a fresh virtual environment and run `python -m playwright install chromium`. From the project root run `python scripts/verify.py` for the integrated suite. For PostgreSQL verification pass `--pg-bin PATH_TO_POSTGRES_BIN` as a non-root user. The script creates a disposable cluster and starts loopback servers. CHROMIUM_PATH optionally selects a compatible Chromium executable. Standalone backend tests run with `python -m pytest -q` in backend.

## Operations and troubleshooting

The frontend reads its API URL at Vite startup/build time. Restart Vite after changing it. A cross-origin deployment needs the frontend origin in CORS_ORIGINS and SPA fallback routing to index.html. If the API is down the catalogue and local garage remain usable. If WebGL fails, retry or use the lightweight mode. Initial dependency installation requires internet access. Configuration, data model, release results and asset credits are in [engineering documentation](docs/engineering/ARCHITECTURE.md).
