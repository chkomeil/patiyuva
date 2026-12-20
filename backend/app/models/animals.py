from datetime import datetime
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .animal_photos import AnimalPhoto
    from .medical_records import MedicalRecord
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Animal(Base):
    __tablename__ = "animals"
    id: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column()
    species: Mapped[str] = mapped_column(
        sa.Enum("dog", "cat", name="species", native_enum=False, create_constraint=True)
    )
    breed: Mapped[str] = mapped_column()
    breed_short: Mapped[str | None] = mapped_column()
    age_months: Mapped[int] = mapped_column()
    gender: Mapped[str] = mapped_column(
        sa.Enum(
            "female", "male", name="gender", native_enum=False, create_constraint=True
        )
    )
    weight_kg: Mapped[float] = mapped_column(default=0)
    description: Mapped[str] = mapped_column(default="")
    status: Mapped[str] = mapped_column(
        sa.Enum(
            "available",
            "pending_adoption",
            "adopted",
            "under_treatment",
            name="animalstatus",
            native_enum=False,
            create_constraint=True,
        )
    )
    code: Mapped[str] = mapped_column(unique=True, default="")
    shelter_id: Mapped[str | None] = mapped_column(
        sa.ForeignKey("shelters.id", ondelete="SET NULL")
    )
    location_label: Mapped[str] = mapped_column(default="")
    vaccine_status: Mapped[str] = mapped_column(
        sa.Enum(
            "complete",
            "in_progress",
            "none",
            name="vaccinestatus",
            native_enum=False,
            create_constraint=True,
        )
    )
    is_neutered: Mapped[bool] = mapped_column(default=False)
    microchip_id: Mapped[str] = mapped_column(default="")
    character: Mapped[str] = mapped_column(default="")
    home_fit: Mapped[str] = mapped_column(default="")
    story: Mapped[list] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql"),
        default=list,
    )
    lifestyles: Mapped[list] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql"),
        default=list,
    )
    traits: Mapped[list] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql"),
        default=list,
    )
    card_tags: Mapped[list] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql"),
        default=list,
    )
    alert_tag: Mapped[str | None] = mapped_column()
    health_badges: Mapped[list] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql"),
        default=list,
    )
    quote: Mapped[str] = mapped_column(default="")
    spotlight: Mapped[dict | None] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql")
    )
    caretaker_note: Mapped[dict | None] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql")
    )
    is_featured: Mapped[bool] = mapped_column(default=False)
    search_text: Mapped[str] = mapped_column(default="")
    position: Mapped[int] = mapped_column()
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), default=sa.func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), onupdate=sa.func.now(), default=sa.func.now()
    )
    photos: Mapped[list["AnimalPhoto"]] = relationship(
        order_by="AnimalPhoto.position", cascade="all, delete-orphan", lazy="selectin"
    )
    vaccinations: Mapped[list["MedicalRecord"]] = relationship(
        order_by="MedicalRecord.position", cascade="all, delete-orphan", lazy="selectin"
    )
    __table_args__ = (
        sa.CheckConstraint("age_months >= 0"),
        sa.CheckConstraint("weight_kg >= 0"),
        sa.Index(
            "uq_animals_featured",
            "is_featured",
            unique=True,
            postgresql_where=sa.text("is_featured"),
            sqlite_where=sa.text("is_featured"),
        ),
    )
