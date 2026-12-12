from datetime import datetime

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


JsonColumn = JSON().with_variant(JSONB(), "postgresql")


class CarRow(Base):
    __tablename__ = "cars"

    id: Mapped[str] = mapped_column(
        String(64),
        primary_key=True,
    )

    make: Mapped[str] = mapped_column(
        String(128),
        nullable=False,
    )

    model: Mapped[str] = mapped_column(
        String(128),
        nullable=False,
    )

    year: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    body_style: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )

    base_price: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    model_path: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    paint_material_name: Mapped[str] = mapped_column(
        String(128),
        nullable=False,
    )

    interface_ids: Mapped[list] = mapped_column(
        JsonColumn,
        nullable=False,
        default=list,
    )

    thumbnail: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    media: Mapped[dict | None] = mapped_column(
        JsonColumn,
        nullable=True,
    )

    specs: Mapped[dict] = mapped_column(
        JsonColumn,
        nullable=False,
    )

    engine_sound_category: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
    )

    compare_with: Mapped[list] = mapped_column(
        JsonColumn,
        nullable=False,
        default=list,
    )

    options: Mapped[list["CarOptionRow"]] = relationship(
        back_populates="car",
        cascade="all, delete-orphan",
    )

    reviews: Mapped[list["ReviewRow"]] = relationship(
        back_populates="car",
        cascade="all, delete-orphan",
    )

    builds: Mapped[list["SavedBuildRow"]] = relationship(
        back_populates="car",
        cascade="all, delete-orphan",
    )


class CarOptionRow(Base):
    __tablename__ = "car_options"

    id: Mapped[str] = mapped_column(
        String(128),
        primary_key=True,
    )

    car_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey(
            "cars.id",
            ondelete="CASCADE",
        ),
        nullable=False,
    )

    category: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
    )

    name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    price_add: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    hex: Mapped[str | None] = mapped_column(
        String(16),
        nullable=True,
    )

    incompatible_with: Mapped[list] = mapped_column(
        JsonColumn,
        nullable=False,
        default=list,
    )

    compatibility: Mapped[dict | None] = mapped_column(
        JsonColumn,
        nullable=True,
    )

    interface_ids: Mapped[list] = mapped_column(
        JsonColumn,
        nullable=False,
        default=list,
    )

    horsepower_override: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    torque_override: Mapped[str | None] = mapped_column(
        String(32),
        nullable=True,
    )

    zero_to_sixty_override: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    top_speed_override: Mapped[str | None] = mapped_column(
        String(32),
        nullable=True,
    )

    car: Mapped["CarRow"] = relationship(
        back_populates="options",
    )


class ReviewRow(Base):
    __tablename__ = "reviews"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
    )

    car_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey(
            "cars.id",
            ondelete="CASCADE",
        ),
        nullable=False,
    )

    author: Mapped[str] = mapped_column(
        String(60),
        nullable=False,
    )

    rating: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    summary: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    car: Mapped["CarRow"] = relationship(
        back_populates="reviews",
    )


class SavedBuildRow(Base):
    __tablename__ = "saved_builds"

    id: Mapped[str] = mapped_column(
        String(12),
        primary_key=True,
    )

    car_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey(
            "cars.id",
            ondelete="CASCADE",
        ),
        nullable=False,
    )

    selected_options: Mapped[dict] = mapped_column(
        JsonColumn,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        server_default=func.now(),
        nullable=False,
    )

    car: Mapped["CarRow"] = relationship(
        back_populates="builds",
    )