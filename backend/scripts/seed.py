#!/usr/bin/env python3
"""
Migrate static catalog JSON into PostgreSQL
(Supabase-compatible).
"""

from __future__ import annotations

import json
from pathlib import Path

from sqlalchemy.orm import Session

from app.database import Base, SessionLocal, engine
from app.models import (
    CarOptionRow,
    CarRow,
    ReviewRow,
)


SEED_FILE = (
    Path(__file__).resolve().parent.parent
    / "seed_data"
    / "cars.json"
)

OPTION_CATEGORIES = [
    "paint",
    "engine",
    "transmission",
    "wheels",
    "interior",
]


def load_seed_data() -> list[dict]:
    with SEED_FILE.open(
        encoding="utf-8",
    ) as handle:
        return json.load(handle)


def upsert_car(
    db: Session,
    car_data: dict,
) -> None:
    car = db.get(
        CarRow,
        car_data["id"],
    )

    if car is None:
        car = CarRow(
            id=car_data["id"],
        )
        db.add(car)

    car.make = car_data["make"]
    car.model = car_data["model"]
    car.year = car_data["year"]
    car.body_style = car_data["bodyStyle"]
    car.base_price = car_data["basePrice"]
    car.model_path = car_data["modelPath"]
    car.paint_material_name = (
        car_data["paintMaterialName"]
    )

    car.interface_ids = car_data.get(
        "interfaceIds",
        [],
    )

    if not car.media:
        car.thumbnail = car_data["thumbnail"]

    car.specs = car_data["specs"]

    car.engine_sound_category = (
        car_data["engineSoundCategory"]
    )

    car.compare_with = car_data.get(
        "compareWith",
        [],
    )

    # Replace the vehicle's option records so the
    # database exactly mirrors the canonical seed catalog.
    db.query(CarOptionRow).filter(
        CarOptionRow.car_id == car.id
    ).delete(
        synchronize_session=False,
    )

    for category in OPTION_CATEGORIES:
        for option in car_data[
            "options"
        ].get(category, []):
            db.add(
                CarOptionRow(
                    id=option["id"],
                    car_id=car.id,
                    category=category,
                    name=option["name"],
                    price_add=option.get(
                        "priceAdd",
                        0,
                    ),
                    hex=option.get("hex"),
                    incompatible_with=option.get(
                        "incompatibleWith",
                        [],
                    ),
                    compatibility=option.get(
                        "compatibility",
                    ),
                    interface_ids=option.get(
                        "interfaceIds",
                        [],
                    ),
                    horsepower_override=option.get(
                        "horsepowerOverride",
                    ),
                    torque_override=option.get(
                        "torqueOverride",
                    ),
                    zero_to_sixty_override=option.get(
                        "zeroToSixtyOverride",
                    ),
                    top_speed_override=option.get(
                        "topSpeedOverride",
                    ),
                )
            )

    for review in car_data.get(
        "reviews",
        [],
    ):
        existing = db.query(ReviewRow.id).filter_by(
            car_id=car.id, author=review["author"], summary=review["summary"],
        ).first()
        if existing:
            continue
        db.add(
            ReviewRow(
                car_id=car.id,
                author=review["author"],
                rating=review["rating"],
                summary=review["summary"],
            )
        )


def main() -> None:
    Base.metadata.create_all(
        bind=engine,
    )

    seed_data = load_seed_data()

    db = SessionLocal()

    try:
        for car_data in seed_data:
            upsert_car(
                db,
                car_data,
            )

        db.commit()

        print(
            f"Seeded {len(seed_data)} cars "
            f"from {SEED_FILE.name}"
        )

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    main()