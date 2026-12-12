# Release verification · 12 December 2026

Windows, Python 3.13.14, Node 24.19.0, npm 11.17.0 and PostgreSQL 17.12. Both release runs use the production Vite bundle, a disposable PostgreSQL cluster, an independent SQLite test database and Chromium. Provider keys are empty. The live provider adapter is exercised with an injected test response and a timeout. No paid provider call is included in the verification.

## Integrated checkout

Installed backend/requirements-test.txt into the first isolated environment. Ran `python scripts/verify.py --pg-bin <PostgreSQL-bin>`. Exit code 0. npm ci installed 347 packages and audited 348 with zero findings. ESLint passed. Six Node tests passed. Vite transformed 1,035 modules and finished in 33.69 seconds. pip check reported no broken requirements. The API imported successfully. PostgreSQL migration and seed each ran twice and returned three vehicles. The six pytest tests passed in 5.22 seconds. Health and catalogue requests returned HTTP 200.

Chromium verified the catalogue, search and make filter, real GLB material update, rear camera, incompatible selection, 500 hp engine override, displayed price, unsaved draft after reload, device save, server share ID, rename, remove, community review, Spanish configured-build review, alternating virtual sets, two/three-car comparison, both race modes, deterministic replay, mobile width, keyboard focus and API outage fallback. The test cluster shut down cleanly.

## Independent extraction

Installed the locked test dependencies in environment B. Extracted the CRC-checked source snapshot into a fresh directory with no private .env, node_modules, database or build output. Ran the same `python scripts/verify.py --pg-bin <PostgreSQL-bin>` there. Exit code 0. npm installed 347 packages and reported zero findings across 348 audited packages. Lint and all six Node tests passed. Vite built 1,035 modules in 20.09 seconds. pip check, API import, both migrations, both three-car seed runs and both HTTP smoke reads succeeded. All six pytest tests passed in 5.71 seconds. The same Chromium journeys completed against the new PostgreSQL cluster and production bundle, including both competition modes and replay. The cluster shut down cleanly.

## Checks and limitations

The verifier executes npm ci, npm run lint, npm test, npm run build, pip check, the backend import, scripts.migrate twice, scripts.seed twice, pytest, HTTP health and catalogue reads, then scripts/browser_smoke.py. There is no standalone TypeScript configuration. The dependency advisory scans were clean following updates. Vite reports the shared 3D chunk exceeds 500 kB. Starlette warns about future removal of its current httpx test-client integration. Neither warning stopped the suites.

The studio, schema validation and provider failure paths were verified with controlled inputs. Manufacturer-specific mesh fidelity, physical engine sound reproduction, installed operating-system voices and live third-party quota availability are outside those test results.

## Published archive

The final 103-file ZIP passed its CRC check and extracted with one top-level directory. From that extraction, setup.ps1 completed a clean npm and Python installation, applied the SQLite migration and seeded three cars. A standalone production build transformed 1,035 modules in 18.60 seconds. The uploaded ZIP is 9,621,491 bytes. GitHub's asset digest matches the local SHA-256 in SHA256SUMS.txt. GitHub Actions independently passed on the [tagged source commit](https://github.com/ammaarkhosa/ConfigurAuto/actions/runs/48992223617).
