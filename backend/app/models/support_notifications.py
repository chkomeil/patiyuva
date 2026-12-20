from datetime import date

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Support(Base):
    __tablename__ = "support_notifications"
    id: Mapped[str] = mapped_column(primary_key=True)
    animal_id: Mapped[str | None] = mapped_column(
        sa.ForeignKey("animals.id", ondelete="SET NULL")
    )
    support_type: Mapped[str] = mapped_column(
        sa.Enum(
            "food",
            "medical",
            "supplies",
            name="supporttype",
            native_enum=False,
            create_constraint=True,
        )
    )
    title: Mapped[str] = mapped_column()
    description: Mapped[str] = mapped_column(default="")
    urgency: Mapped[str] = mapped_column(
        sa.Enum(
            "low",
            "medium",
            "high",
            "critical",
            name="urgency",
            native_enum=False,
            create_constraint=True,
        )
    )
    status: Mapped[str] = mapped_column(
        sa.Enum(
            "published",
            "draft",
            "completed",
            name="supportstatus",
            native_enum=False,
            create_constraint=True,
        )
    )
    target_amount: Mapped[int] = mapped_column()
    code: Mapped[str] = mapped_column(unique=True, default="")
    subtitle: Mapped[str] = mapped_column(default="")
    collected_amount: Mapped[int] = mapped_column(default=0)
    unit: Mapped[str] = mapped_column()
    unit_size_kg: Mapped[float | None] = mapped_column()
    collected_noun: Mapped[str] = mapped_column(default="")
    unit_price: Mapped[int] = mapped_column(default=0)
    deadline: Mapped[date | None] = mapped_column()
    image: Mapped[str] = mapped_column(default="")
    image_alt: Mapped[str] = mapped_column(default="")
    details: Mapped[str] = mapped_column(default="")
    item: Mapped[str] = mapped_column(default="")
    delivery: Mapped[str] = mapped_column(default="")
    delivery_time: Mapped[str] = mapped_column(default="")
    contribute_text: Mapped[str] = mapped_column(default="")
    package_notes: Mapped[list] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql")
    )
    is_featured: Mapped[bool] = mapped_column(default=False)
    position: Mapped[int] = mapped_column()
    __table_args__ = (
        sa.CheckConstraint("target_amount >= 1"),
        sa.CheckConstraint("collected_amount >= 0"),
        sa.CheckConstraint("unit_price >= 0"),
        sa.Index(
            "uq_support_notifications_featured",
            "is_featured",
            unique=True,
            postgresql_where=sa.text("is_featured"),
            sqlite_where=sa.text("is_featured"),
        ),
    )
