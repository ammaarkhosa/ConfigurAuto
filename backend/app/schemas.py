from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


EngineSoundCategory = Literal[
    "v8-muscle",
    "i4-sport",
    "v6-luxury",
    "ev-hum",
    "diesel-truck",
]

OptionCategory = Literal[
    "paint",
    "engine",
    "transmission",
    "wheels",
    "interior",
]


class PartCompatibilitySchema(BaseModel):
    """
    Hard technical compatibility rules only.

    These fields must never represent:
    - price
    - comfort
    - aesthetics
    - fuel economy
    - performance preference
    - manufacturer recommendation
    """

    model_config = ConfigDict(
        populate_by_name=True,
    )

    compatibleVehicleIds: list[str] = Field(
        default_factory=list,
    )

    incompatibleVehicleIds: list[str] = Field(
        default_factory=list,
    )

    requiresOptionIds: list[str] = Field(
        default_factory=list,
    )

    requiresCategories: list[OptionCategory] = Field(
        default_factory=list,
    )

    requiredInterfaceIds: list[str] = Field(
        default_factory=list,
    )

    requiredDrivetrains: list[str] = Field(
        default_factory=list,
    )

    conflicts: list[str] = Field(
        default_factory=list,
    )


class VehicleMediaSchema(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
    )

    thumbnail: str
    original: str | None = None
    serpapiThumbnail: str | None = None
    source: str | None = None
    sourceUrl: str | None = None
    title: str | None = None
    licenseDetailsUrl: str | None = None
    originalWidth: int | None = None
    originalHeight: int | None = None
    query: str
    confidence: float
    score: float
    matchReasons: list[str] = Field(
        default_factory=list,
    )
    resolvedAt: str


class CarOptionSchema(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
    )

    id: str

    name: str

    priceAdd: int = 0

    hex: str | None = None

    incompatibleWith: list[str] = Field(
        default_factory=list,
    )

    compatibility: PartCompatibilitySchema | None = None

    interfaceIds: list[str] = Field(
        default_factory=list,
    )

    horsepowerOverride: int | None = None

    torqueOverride: str | None = None

    zeroToSixtyOverride: float | None = None

    topSpeedOverride: str | None = None


class CarSpecsSchema(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
    )

    horsepower: int

    torque: str

    zeroToSixty: float

    topSpeed: str

    drivetrain: str


class CarReviewSchema(BaseModel):
    author: str

    rating: float

    summary: str


class CarOptionsByCategorySchema(BaseModel):
    paint: list[CarOptionSchema]

    engine: list[CarOptionSchema]

    transmission: list[CarOptionSchema]

    wheels: list[CarOptionSchema]

    interior: list[CarOptionSchema]


class CarSchema(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
    )

    id: str

    make: str

    model: str

    year: int

    bodyStyle: str

    basePrice: int

    modelPath: str

    paintMaterialName: str

    interfaceIds: list[str] = Field(
        default_factory=list,
    )

    thumbnail: str

    media: VehicleMediaSchema | None = None

    specs: CarSpecsSchema

    engineSoundCategory: EngineSoundCategory

    options: CarOptionsByCategorySchema

    reviews: list[CarReviewSchema]

    compareWith: list[str]


class ReviewCreateSchema(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    carId: str

    author: str = Field(
        min_length=2,
        max_length=60,
    )

    rating: float = Field(
        ge=1,
        le=5,
    )

    summary: str = Field(
        min_length=10,
        max_length=500,
    )

    @field_validator("rating")
    @classmethod
    def round_rating(cls, value: float) -> float:
        if not (value * 2).is_integer():
            raise ValueError("Choose a whole or half star.")
        return value


class BuildCreateSchema(BaseModel):
    carId: str

    selectedOptions: dict[str, str | None]


class SavedBuildSchema(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
    )

    id: str

    carId: str
    selectedOptions: dict[str, str | None]


class BuildCreateResponseSchema(BaseModel):
    id: str

    shareUrl: str