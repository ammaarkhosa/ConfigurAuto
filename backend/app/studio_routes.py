from typing import Literal

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.limiter import limiter
from app.routes import _load_car, _validate_build_selections
from app.services.studio import choose_location, generate_commentary, sample_script

router = APIRouter()


class StudioRequest(BaseModel):
    carId: str
    selectedOptions: dict[str, str | None] = Field(default_factory=dict)
    language: Literal["en", "es"] = "en"
    style: Literal["touring", "track"] = "touring"
    history: list[str] = Field(default_factory=list, max_length=6)


class StudioSession(BaseModel):
    locationId: str
    location: str
    terrain: str
    color: str
    mode: Literal["sample", "live", "provider-unavailable"]
    script: str


@router.post("/studio", response_model=StudioSession)
@limiter.limit("12/hour")
def create_session(request: Request, payload: StudioRequest, db: Session = Depends(get_db)):
    car = _load_car(db, payload.carId)
    selections = _validate_build_selections(car, payload.selectedOptions)
    selected = {opt.id: opt for opt in car.options}
    hp = car.specs["horsepower"]
    for opt_id in selections.values():
        option = selected.get(opt_id)
        if option and option.horsepower_override is not None:
            hp = option.horsepower_override
    name = f"{car.year} {car.make} {car.model}"
    loc, place, terrain, color = choose_location(payload.history, payload.style)
    script = sample_script(name, hp, payload.language, payload.style)
    mode = "sample"
    if settings.ai_provider == "openai" and settings.ai_api_key:
        try:
            script = generate_commentary({"vehicle": name, "horsepower": hp, "staged_location": place}, payload.language, payload.style)
            mode = "live"
        except (OSError, ValueError, LookupError, TypeError):
            mode = "provider-unavailable"
    return StudioSession(locationId=loc, location=place, terrain=terrain, color=color, mode=mode, script=script)
