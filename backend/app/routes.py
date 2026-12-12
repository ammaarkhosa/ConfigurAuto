import secrets
import string

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.limiter import limiter
from app.models import CarRow, ReviewRow, SavedBuildRow
from app.schemas import (
    BuildCreateResponseSchema,
    BuildCreateSchema,
    CarReviewSchema,
    CarSchema,
    ReviewCreateSchema,
    SavedBuildSchema,
)
from app.services.car_service import car_row_to_schema
from app.services.review_validation import validate_review_content
from app.services.vehicle_media import (
    is_media_cache_fresh,
    resolve_vehicle_media,
)

router = APIRouter()

SHORT_ID_ALPHABET = string.ascii_lowercase + string.digits

OPTION_CATEGORIES = (
    "paint",
    "engine",
    "transmission",
    "wheels",
    "interior",
)


def _normalize_id_list(value) -> list[str]:
    if not isinstance(value, list):
        return []

    return list(
        dict.fromkeys(
            item.strip()
            for item in value
            if isinstance(item, str) and item.strip()
        )
    )


def _option_compatibility(option) -> dict:
    compatibility = (
        option.compatibility
        if isinstance(
            option.compatibility,
            dict,
        )
        else {}
    )

    return {
        "compatibleVehicleIds": _normalize_id_list(
            compatibility.get(
                "compatibleVehicleIds"
            )
        ),
        "incompatibleVehicleIds": _normalize_id_list(
            compatibility.get(
                "incompatibleVehicleIds"
            )
        ),
        "requiresOptionIds": _normalize_id_list(
            compatibility.get(
                "requiresOptionIds"
            )
        ),
        "requiresCategories": _normalize_id_list(
            compatibility.get(
                "requiresCategories"
            )
        ),
        "requiredInterfaceIds": _normalize_id_list(
            compatibility.get(
                "requiredInterfaceIds"
            )
        ),
        "requiredDrivetrains": _normalize_id_list(
            compatibility.get(
                "requiredDrivetrains"
            )
        ),
        "conflicts": _normalize_id_list(
            compatibility.get(
                "conflicts"
            )
        ),
    }


def _validate_build_selections(
    car: CarRow,
    selections: dict[str, str | None],
) -> dict[str, str | None]:
    """
    Validate a saved build against hard technical
    compatibility rules.

    Price, comfort, aesthetics, fuel economy,
    rarity, performance preference, and manufacturer
    recommendations are deliberately not validation
    restrictions.
    """

    if not isinstance(selections, dict):
        raise HTTPException(
            status_code=400,
            detail={
                "message": (
                    "Build selections must be "
                    "an object."
                ),
                "reasonCode": (
                    "invalid-selections"
                ),
            },
        )

    unknown_categories = sorted(
        set(selections)
        - set(OPTION_CATEGORIES)
    )

    if unknown_categories:
        raise HTTPException(
            status_code=400,
            detail={
                "message": (
                    "Build contains unknown "
                    "option categories."
                ),
                "categories": unknown_categories,
                "reasonCode": (
                    "unknown-category"
                ),
            },
        )

    options_by_category = {
        category: {
            option.id: option
            for option in car.options
            if option.category == category
        }
        for category in OPTION_CATEGORIES
    }

    normalized = {
        category: selections.get(
            category
        )
        for category in OPTION_CATEGORIES
    }

    selected_by_category = {}
    selected_by_id = {}

    for category, option_id in normalized.items():
        if option_id is None:
            continue

        if (
            not isinstance(
                option_id,
                str,
            )
            or not option_id.strip()
        ):
            raise HTTPException(
                status_code=400,
                detail={
                    "message": (
                        "Selected option IDs "
                        "must be strings or null."
                    ),
                    "category": category,
                    "optionId": option_id,
                    "reasonCode": (
                        "invalid-option-id"
                    ),
                },
            )

        option = options_by_category[
            category
        ].get(option_id)

        if option is None:
            raise HTTPException(
                status_code=400,
                detail={
                    "message": (
                        "Selected option does "
                        "not exist for this vehicle."
                    ),
                    "category": category,
                    "optionId": option_id,
                    "reasonCode": (
                        "unknown-option"
                    ),
                },
            )

        if option_id in selected_by_id:
            raise HTTPException(
                status_code=400,
                detail={
                    "message": (
                        "The same option cannot "
                        "be selected more than once."
                    ),
                    "optionId": option_id,
                    "reasonCode": (
                        "duplicate-option"
                    ),
                },
            )

        selected_by_category[
            category
        ] = option

        selected_by_id[
            option_id
        ] = option

    def selected_options_except(
        category: str,
    ):
        return [
            option
            for selected_category, option
            in selected_by_category.items()
            if selected_category != category
        ]

    def installed_interfaces(
        category: str,
    ) -> set[str]:
        interfaces = set(
            _normalize_id_list(
                car.interface_ids
            )
        )

        for option in selected_options_except(
            category
        ):
            interfaces.update(
                _normalize_id_list(
                    option.interface_ids
                )
            )

        return interfaces

    for category, candidate in (
        selected_by_category.items()
    ):
        rules = _option_compatibility(
            candidate
        )

        if (
            rules[
                "compatibleVehicleIds"
            ]
            and car.id
            not in rules[
                "compatibleVehicleIds"
            ]
        ):
            raise HTTPException(
                status_code=400,
                detail={
                    "message": (
                        "This part is not "
                        "physically compatible "
                        "with this vehicle."
                    ),
                    "category": category,
                    "optionId": candidate.id,
                    "reasonCode": (
                        "vehicle-not-allowed"
                    ),
                    "rule": (
                        "compatibleVehicleIds"
                    ),
                },
            )

        if (
            car.id
            in rules[
                "incompatibleVehicleIds"
            ]
        ):
            raise HTTPException(
                status_code=400,
                detail={
                    "message": (
                        "This part is physically "
                        "incompatible with this "
                        "vehicle."
                    ),
                    "category": category,
                    "optionId": candidate.id,
                    "reasonCode": (
                        "vehicle-excluded"
                    ),
                    "rule": (
                        "incompatibleVehicleIds"
                    ),
                },
            )

        drivetrain = (
            car.specs.get(
                "drivetrain"
            )
            if isinstance(
                car.specs,
                dict,
            )
            else None
        )

        if (
            rules[
                "requiredDrivetrains"
            ]
            and drivetrain
            not in rules[
                "requiredDrivetrains"
            ]
        ):
            raise HTTPException(
                status_code=400,
                detail={
                    "message": (
                        "This part requires a "
                        f"{' or '.join(rules['requiredDrivetrains'])} "
                        "drivetrain."
                    ),
                    "category": category,
                    "optionId": candidate.id,
                    "reasonCode": (
                        "drivetrain-not-allowed"
                    ),
                    "rule": (
                        "requiredDrivetrains"
                    ),
                },
            )

        other_selected_ids = {
            option.id
            for option in selected_options_except(
                category
            )
        }

        for required_option_id in (
            rules["requiresOptionIds"]
        ):
            if (
                required_option_id
                not in other_selected_ids
            ):
                required_option = next(
                    (
                        option
                        for option in car.options
                        if option.id
                        == required_option_id
                    ),
                    None,
                )

                raise HTTPException(
                    status_code=400,
                    detail={
                        "message": (
                            f"Requires "
                            f"{required_option.name}."
                            if required_option
                            else (
                                "A required "
                                "compatible part "
                                "is not installed."
                            )
                        ),
                        "category": category,
                        "optionId": candidate.id,
                        "reasonCode": (
                            "missing-required-option"
                        ),
                        "requiredOptionId":
                            required_option_id,
                        "rule": (
                            "requiresOptionIds"
                        ),
                    },
                )

        for required_category in (
            rules["requiresCategories"]
        ):
            if (
                required_category
                not in OPTION_CATEGORIES
            ):
                continue

            if (
                required_category != category
                and normalized.get(
                    required_category
                ) is None
            ):
                raise HTTPException(
                    status_code=400,
                    detail={
                        "message": (
                            f"Requires a selected "
                            f"{required_category} "
                            "part."
                        ),
                        "category": category,
                        "optionId": candidate.id,
                        "reasonCode": (
                            "missing-required-category"
                        ),
                        "requiredCategory":
                            required_category,
                        "rule": (
                            "requiresCategories"
                        ),
                    },
                )

        available_interfaces = (
            installed_interfaces(
                category
            )
        )

        missing_interfaces = [
            interface_id
            for interface_id in (
                rules["requiredInterfaceIds"]
            )
            if interface_id
            not in available_interfaces
        ]

        if missing_interfaces:
            raise HTTPException(
                status_code=400,
                detail={
                    "message": (
                        "A required physical "
                        "mounting/interface "
                        "is not available."
                    ),
                    "category": category,
                    "optionId": candidate.id,
                    "reasonCode": (
                        "missing-interface"
                    ),
                    "missingInterfaceIds":
                        missing_interfaces,
                    "rule": (
                        "requiredInterfaceIds"
                    ),
                },
            )

        candidate_conflicts = set(
            _normalize_id_list(
                candidate.incompatible_with
            )
        )

        candidate_conflicts.update(
            rules["conflicts"]
        )

        for (
            other_category,
            other,
        ) in selected_by_category.items():

            if (
                other_category
                == category
            ):
                continue

            other_rules = (
                _option_compatibility(
                    other
                )
            )

            other_conflicts = set(
                _normalize_id_list(
                    other.incompatible_with
                )
            )

            other_conflicts.update(
                other_rules["conflicts"]
            )

            if (
                other.id
                in candidate_conflicts
                or candidate.id
                in other_conflicts
            ):
                raise HTTPException(
                    status_code=400,
                    detail={
                        "message": (
                            "Not physically "
                            f"compatible with "
                            f"{other.name}."
                        ),
                        "category": category,
                        "optionId": candidate.id,
                        "reasonCode": (
                            "conflict"
                        ),
                        "conflictingOptionId":
                            other.id,
                        "conflictingCategory":
                            other_category,
                        "rule": "conflicts",
                    },
                )

    return normalized


def _generate_short_id(
    db: Session,
) -> str:
    for _ in range(12):
        candidate = "".join(
            secrets.choice(
                SHORT_ID_ALPHABET
            )
            for _ in range(8)
        )

        exists = (
            db.query(
                SavedBuildRow.id
            )
            .filter(
                SavedBuildRow.id
                == candidate
            )
            .first()
        )

        if not exists:
            return candidate

    raise HTTPException(
        status_code=500,
        detail=(
            "Unable to generate unique "
            "build id."
        ),
    )


def _load_car(
    db: Session,
    car_id: str,
) -> CarRow:
    car = (
        db.query(CarRow)
        .options(
            joinedload(
                CarRow.options
            ),
            joinedload(
                CarRow.reviews
            ),
        )
        .filter(
            CarRow.id == car_id
        )
        .first()
    )

    if not car:
        raise HTTPException(
            status_code=404,
            detail="Car not found.",
        )

    return car


def _resolve_car_media_if_needed(
    db: Session,
    car: CarRow,
    force: bool = False,
) -> bool:
    if (
        not force
        and is_media_cache_fresh(
            car.media
        )
    ):
        return False

    media = resolve_vehicle_media(
        make=car.make,
        model=car.model,
        year=car.year,
    )

    car.media = media
    car.thumbnail = media[
        "thumbnail"
    ]

    db.add(car)

    return True


@router.get("/health")
def health_check():
    return {
        "status": "ok"
    }


@router.get(
    "/cars",
    response_model=list[CarSchema],
)
def list_cars(
    limit: int | None = Query(None, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    cars = (
        db.query(CarRow)
        .options(
            joinedload(
                CarRow.options
            ),
            joinedload(
                CarRow.reviews
            ),
        )
        .order_by(
            CarRow.make,
            CarRow.model,
        )
        .offset(offset).limit(limit)
        .all()
    )

    # Media searches run through the separately rate-limited refresh endpoint.

    return [
        car_row_to_schema(
            car
        )
        for car in cars
    ]


@router.get(
    "/cars/{car_id}",
    response_model=CarSchema,
)
def get_car(
    car_id: str,
    db: Session = Depends(get_db),
):
    return car_row_to_schema(
        _load_car(
            db,
            car_id,
        )
    )


@router.post(
    "/cars/{car_id}/media/refresh",
    response_model=CarSchema,
)
@limiter.limit("20/hour")
def refresh_car_media(
    request: Request,
    car_id: str,
    db: Session = Depends(get_db),
):
    car = _load_car(
        db,
        car_id,
    )

    try:
        _resolve_car_media_if_needed(
            db,
            car,
            force=True,
        )

        db.commit()
        db.refresh(car)

    except Exception as exc:
        db.rollback()

        raise HTTPException(
            status_code=502,
            detail="Vehicle image service is unavailable.",
        ) from exc

    return car_row_to_schema(
        car
    )


@router.post(
    "/reviews",
    response_model=CarReviewSchema,
)
@limiter.limit("5/hour")
def create_review(
    request: Request,
    payload: ReviewCreateSchema,
    db: Session = Depends(get_db),
):
    _load_car(
        db,
        payload.carId,
    )

    try:
        validate_review_content(
            payload.author.strip(),
            payload.summary.strip(),
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    review = ReviewRow(
        car_id=payload.carId,
        author=payload.author.strip(),
        rating=payload.rating,
        summary=payload.summary.strip(),
    )

    db.add(review)
    db.commit()
    db.refresh(review)

    return CarReviewSchema(
        author=review.author,
        rating=review.rating,
        summary=review.summary,
    )


@router.post(
    "/builds",
    response_model=BuildCreateResponseSchema,
)
@limiter.limit("30/hour")
def create_build(
    request: Request,
    payload: BuildCreateSchema,
    db: Session = Depends(get_db),
):
    car = _load_car(
        db,
        payload.carId,
    )

    normalized_selections = (
        _validate_build_selections(
            car,
            payload.selectedOptions,
        )
    )

    build_id = _generate_short_id(
        db
    )

    build = SavedBuildRow(
        id=build_id,
        car_id=payload.carId,
        selected_options=(
            normalized_selections
        ),
    )

    db.add(build)
    db.commit()

    return BuildCreateResponseSchema(
        id=build_id,
        shareUrl=f"/build/{build_id}",
    )


@router.get(
    "/builds",
    response_model=list[SavedBuildSchema],
)
def list_builds():
    # Share IDs are bearer links. Garage membership is held on each device.
    return []


@router.get(
    "/builds/{build_id}",
    response_model=SavedBuildSchema,
)
def get_build(
    build_id: str,
    db: Session = Depends(get_db),
):
    build = (
        db.query(
            SavedBuildRow
        )
        .filter(
            SavedBuildRow.id
            == build_id
        )
        .first()
    )

    if not build:
        raise HTTPException(
            status_code=404,
            detail="Build not found.",
        )

    return SavedBuildSchema(
        id=build.id,
        carId=build.car_id,
        selectedOptions=(
            build.selected_options
        ),
    )