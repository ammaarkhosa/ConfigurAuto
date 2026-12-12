# Runtime architecture

React Router mounts Garage, Configurator, Compare, Studio, Competition and legacy build redirects under CarsProvider. Vite imports the backend seed JSON into the static catalogue. API requests replace those records with serialized database rows. Zustand owns the selected options, paint and vehicle. Price, fitment and effective specs are pure calculations. Session storage retains a draft per vehicle, local storage retains named garage entries and the location history stays in tab session storage.

FastAPI validates requests with Pydantic. SQLAlchemy scopes a session to each request. SQLite supports local setup and PostgreSQL stores production JSON as JSONB. SerpApi and the optional AI provider run on the server. Reference photos are decoded on-device and reduced to appearance parameters. Browser speech synthesis reads the transcript. Only the catalogue ID, selected options, style, language and recent location IDs go to the studio endpoint.

The AI script provider receives the chosen vehicle’s catalogue figures. The live path uses a server-side credential and a bounded timeout; the sample path runs without credentials.

The procedural/GLB viewer and studio use React Three Fiber. The concept model is requested on demand and its paint materials are cloned. Race results and animation consume one seeded calculation. Source data, assumptions and visible units stay together in src/utils/race.js and src/pages/Competition.jsx.

See [API](API_CONTRACTS.md), [database](DATABASE.md), [environment](ENVIRONMENT.md), [assets](ASSET_REGISTER.md), [verification](VERIFICATION_REPORT.md) and [release notes](RELEASE_NOTES.md).

## Catalogue provenance

Base engine output and torque match the published figures for these powertrains. Racing outcomes, upgrade deltas, historical prices and fitment combinations are simulator data. Sources include [Ford Mustang GT specifications](https://www.ford.com/cars/mustang/compare-models/), [Porsche 992 GT3 PDK technical data](https://newsroom.porsche.com/dam/jcr%3A15fa49de-7fc3-4770-a09d-1b8bf451ddbd/PAG-992-911GT3-PDK-EN.pdf) and [Chevrolet Z06 technical sheet](https://media.chevrolet.com/content/dam/Media/images/US/Vehicles/Chevrolet/Cars/Corvette_Z06/2024/2024-Chevrolet-Corvette-Z06-082323.pdf).
