"""Apply versioned, additive migrations in one transaction."""
import hashlib
from pathlib import Path
from sqlalchemy import text
from app import models
from app.database import engine

SQL = Path(__file__).resolve().parents[1] / "sql"


def migrate():
    with engine.begin() as db:
        postgres = db.dialect.name == "postgresql"
        if postgres:
            db.execute(text("SELECT pg_advisory_xact_lock(82731529)"))
        db.execute(text("CREATE TABLE IF NOT EXISTS schema_versions (name VARCHAR(128) PRIMARY KEY, checksum VARCHAR(64) NOT NULL)"))
        applied = dict(db.execute(text("SELECT name, checksum FROM schema_versions")).all())
        paths = [SQL / "schema.sql", *sorted(SQL.glob("migrations_*.sql"))] if postgres else []
        if not postgres:
            models.Base.metadata.create_all(db)
        for path in paths:
            script = path.read_text(encoding="utf8")
            digest = hashlib.sha256(script.replace("\r\n", "\n").encode()).hexdigest()
            if path.name in applied:
                if applied[path.name] != digest:
                    raise RuntimeError(f"Applied migration changed: {path.name}")
                continue
            db.exec_driver_sql(script)
            db.execute(text("INSERT INTO schema_versions VALUES (:name, :digest)"), {"name":path.name,"digest":digest})


if __name__ == "__main__":
    migrate()
    print("Schema ready.")
