import os
import tempfile
from pathlib import Path

# Create the isolated database before importing settings or the application.
_scratch = tempfile.TemporaryDirectory()
os.environ.update(DATABASE_URL="sqlite:///" + (Path(_scratch.name)/"suite.db").as_posix(), AI_PROVIDER="sample", SERPAPI_KEY="", AI_API_KEY="")

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from app.main import app
from app.config import settings
from app.services.studio import LOCATIONS, choose_location
from app.services.vehicle_media import is_media_cache_fresh
from scripts.migrate import migrate
from scripts.seed import main as seed

client = TestClient(app)
CAR = "mustang-gt-2026"


@pytest.fixture(scope="module", autouse=True)
def setup():
    migrate()
    migrate()
    seed()
    yield
    from app.database import engine
    engine.dispose()
    _scratch.cleanup()


def test_catalogue_detail_health():
    assert client.get("/health").json() == {"status":"ok"}
    cars = client.get("/cars").json()
    assert len(cars) == len(set(c["id"] for c in cars)) == 3
    assert client.get("/cars/"+CAR).json()["specs"]["horsepower"] == 480
    assert client.get("/cars/missing").status_code == 404


def test_build_persistence_and_validation():
    payload = {"carId": CAR, "selectedOptions":{"paint":"mustang-paint-rapid"}}
    response = client.post("/builds", json=payload)
    response.raise_for_status()
    saved = client.get("/builds/"+response.json()["id"]).json()
    assert saved["selectedOptions"]["paint"] == payload["selectedOptions"]["paint"]
    assert client.get("/builds").json() == []
    for bad in [{"engine":"unknown"},{"wrong":"x"},{"engine":"mustang-engine-darkhorse","transmission":"mustang-trans-auto"}]:
        assert client.post("/builds",json={**payload,"selectedOptions":bad}).status_code == 400


def test_reseed_preserves_submitted_reviews_and_builds():
    review = {"carId":CAR,"author":"Test Driver","summary":"Consistent steering response.","rating":4.5}
    assert client.post("/reviews",json=review).is_success
    before = client.get("/cars/"+CAR).json()["reviews"]
    seed()
    assert client.get("/cars/"+CAR).json()["reviews"] == before
    assert client.post("/reviews",json={**review,"author":"    "}).status_code == 422
    assert client.post("/reviews",json={**review,"summary":"visit https://example.org"}).status_code == 400


def test_location_rotation():
    history = []
    for _ in LOCATIONS:
        history.append(choose_location(history, "touring")[0])
    assert len(set(history)) == len(LOCATIONS)


def test_studio_and_provider_fallback(monkeypatch):
    payload = {"carId":CAR,"language":"es","style":"track","selectedOptions":{"engine":"mustang-engine-darkhorse"}}
    result = client.post("/studio",json=payload).json()
    assert result["mode"] == "sample" and "500 caballos" in result["script"]
    second = client.post("/studio",json={**payload,"history":[result["locationId"]]}).json()
    assert second["locationId"] != result["locationId"]
    monkeypatch.setattr(settings,"ai_provider","openai")
    monkeypatch.setattr(settings,"ai_api_key",SecretStr("test-only"))
    def unavailable(*args):
        raise TimeoutError()
    monkeypatch.setattr("app.studio_routes.generate_commentary",unavailable)
    assert client.post("/studio",json=payload).json()["mode"] == "provider-unavailable"
    monkeypatch.setattr("app.studio_routes.generate_commentary",lambda *args:"Una reseña de prueba.")
    assert client.post("/studio",json=payload).json()["mode"] == "live"


def test_media_freshness_and_safe_failure(monkeypatch):
    from datetime import datetime, timezone
    assert is_media_cache_fresh({"resolvedAt":datetime.now(timezone.utc).isoformat()})
    assert not is_media_cache_fresh({"resolvedAt":"invalid"})
    def unavailable(**kwargs):
        raise ValueError("internal provider diagnostic")
    monkeypatch.setattr("app.routes.resolve_vehicle_media", unavailable)
    response=client.post("/cars/"+CAR+"/media/refresh")
    assert response.status_code == 502 and "diagnostic" not in response.text
