from app.models import CarOptionRow, CarRow
from app.schemas import (
    CarOptionSchema,
    CarOptionsByCategorySchema,
    CarReviewSchema,
    CarSchema,
    CarSpecsSchema,
    VehicleMediaSchema,
)


OPTION_CATEGORIES = [
    "paint",
    "engine",
    "transmission",
    "wheels",
    "interior",
]


def _option_row_to_schema(
    row: CarOptionRow,
) -> CarOptionSchema:
    payload = {
        "id": row.id,
        "name": row.name,
        "priceAdd": row.price_add,
        "hex": row.hex,
        "incompatibleWith": (
            row.incompatible_with or []
        ),
        "compatibility": (
            row.compatibility or None
        ),
        "interfaceIds": (
            row.interface_ids or []
        ),
    }

    if row.horsepower_override is not None:
        payload["horsepowerOverride"] = (
            row.horsepower_override
        )

    if row.torque_override is not None:
        payload["torqueOverride"] = (
            row.torque_override
        )

    if row.zero_to_sixty_override is not None:
        payload["zeroToSixtyOverride"] = (
            row.zero_to_sixty_override
        )

    if row.top_speed_override is not None:
        payload["topSpeedOverride"] = (
            row.top_speed_override
        )

    return CarOptionSchema.model_validate(
        payload,
    )


def _media_to_schema(
    media: dict | None,
) -> VehicleMediaSchema | None:
    if not media:
        return None

    return VehicleMediaSchema.model_validate(
        media,
    )


def car_row_to_schema(
    car: CarRow,
) -> CarSchema:
    grouped: dict[
        str,
        list[CarOptionSchema],
    ] = {
        category: []
        for category in OPTION_CATEGORIES
    }

    for option in car.options:
        if option.category in grouped:
            grouped[option.category].append(
                _option_row_to_schema(option)
            )

    reviews = [
        CarReviewSchema(
            author=review.author,
            rating=review.rating,
            summary=review.summary,
        )
        for review in sorted(
            car.reviews,
            key=lambda item: (item.created_at, item.id),
        )
    ]

    return CarSchema(
        id=car.id,
        make=car.make,
        model=car.model,
        year=car.year,
        bodyStyle=car.body_style,
        basePrice=car.base_price,
        modelPath=car.model_path,
        paintMaterialName=car.paint_material_name,
        interfaceIds=car.interface_ids or [],
        thumbnail=car.thumbnail,
        media=_media_to_schema(
            car.media
        ),
        specs=CarSpecsSchema.model_validate(
            car.specs
        ),
        engineSoundCategory=car.engine_sound_category,
        options=CarOptionsByCategorySchema.model_validate(
            grouped
        ),
        reviews=reviews,
        compareWith=car.compare_with or [],
    )