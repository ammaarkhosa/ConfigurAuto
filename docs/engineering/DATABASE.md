# Database and migration procedure

cars owns car_options, reviews and saved_builds by foreign key. Option IDs are stable catalogue identifiers. JSON/JSONB carries technical rules, selected IDs, media provenance and compact spec records. Saved rows have opaque share IDs. Reviews use half-star validation at the API boundary.

From backend run `python -m scripts.migrate` and `python -m scripts.seed`. SQLite creates ORM tables locally. PostgreSQL applies schema.sql then numbered migrations in a transaction protected by an advisory lock. schema_versions records normalized checksums. Use a new numbered SQL file for later changes. Reseeding refreshes canonical options in a transaction and preserves submitted reviews, server builds and previously resolved media.

Before upgrading an established PostgreSQL installation take a pg_dump and test its restore into a separate database. Failed transactional DDL rolls back. For a completed structural downgrade, restore the pre-upgrade backup into a new database and switch DATABASE_URL after verification. Keep the previous instance until the restored data has been checked.
