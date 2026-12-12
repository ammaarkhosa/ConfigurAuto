# API contracts

| Method | Path | Input / result |
|---|---|---|
| GET | /health | Application liveness |
| GET | /cars | Array of catalogue records, options, reviews and media |
| GET | /cars/{id} | One car, 404 for an unknown ID |
| POST | /cars/{id}/media/refresh | Rate-limited provider lookup, updates cached media on success |
| POST | /reviews | carId, author, half-star rating from 1 to 5, summary. Returns saved review |
| POST | /builds | carId, selectedOptions keyed by category. Returns id and shareUrl |
| GET | /builds/{id} | Bearer link lookup returning carId and selectedOptions |
| GET | /builds | Empty collection for anonymous legacy clients. Device garage manages its own membership |
| POST | /studio | carId, selectedOptions, language en/es, style track/touring and up to six history IDs. Returns mode, script, locationId, location, terrain and color |

The interactive OpenAPI document provides field-level schemas. Invalid options cause a 400 response. Pydantic field errors return 422, unknown records return 404, rate-limited clients receive 429 and unavailable media resolution returns 502. The studio can return a labelled sample if a provider times out. No reference images reach the API.
