# Device garage and immutable share links

The original anonymous global build listing exposed every share ID. Preserve read-by-ID for existing links, store device membership per localStorage key, and remove enumeration. Rename and remove operate on the device list. There is no account or cross-device sync. URL shares carry options and are independently validated.

Use SQLite for zero-service local development while retaining the PostgreSQL schema and native JSONB in production. Apply additive SQL files transactionally with an advisory lock and checksum ledger. Keep global review history out of the database: each tab provides recent location IDs and keeps its reproducible transcript and set.
