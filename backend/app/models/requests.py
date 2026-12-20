from datetime import datetime

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class StaffRequest(Base):
    __tablename__ = "requests"
    id: Mapped[str] = mapped_column(primary_key=True)
    type: Mapped[str] = mapped_column(
        sa.Enum(
            "adoption",
            "volunteer",
            "visit",
            "contribution",
            name="requesttype",
            native_enum=False,
            create_constraint=True,
        )
    )
    applicant: Mapped[str] = mapped_column()
    phone: Mapped[str] = mapped_column(default="")
    phone_normalized: Mapped[str] = mapped_column(index=True)
    email: Mapped[str | None] = mapped_column()
    animal_id: Mapped[str | None] = mapped_column(
        sa.ForeignKey("animals.id", ondelete="SET NULL")
    )
    campaign_id: Mapped[str | None] = mapped_column(
        sa.ForeignKey("support_notifications.id", ondelete="SET NULL")
    )
    role_id: Mapped[str | None] = mapped_column(
        sa.ForeignKey("volunteer_roles.id", ondelete="SET NULL")
    )
    shift_id: Mapped[str | None] = mapped_column(
        sa.ForeignKey("volunteer_shifts.id", ondelete="SET NULL")
    )
    quantity: Mapped[int] = mapped_column(default=0)
    amount: Mapped[int] = mapped_column(default=0)
    target: Mapped[str] = mapped_column()
    status: Mapped[str] = mapped_column()
    reply: Mapped[str] = mapped_column(default="")
    reply_author: Mapped[str | None] = mapped_column()
    replied_at: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True))
    counted: Mapped[bool] = mapped_column(default=False)
    details: Mapped[dict] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql"),
        default=dict,
    )
    user_id: Mapped[str | None] = mapped_column(
        sa.ForeignKey("users.id", ondelete="SET NULL")
    )
    public_status_label: Mapped[str | None] = mapped_column()
    public_status_icon: Mapped[str | None] = mapped_column()
    public_status_tone: Mapped[str | None] = mapped_column()
    public_title: Mapped[str | None] = mapped_column()
    public_details: Mapped[str | None] = mapped_column()
    public_note: Mapped[str | None] = mapped_column()
    note_animal_ids: Mapped[list] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql"),
        default=list,
    )
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), default=sa.func.now()
    )
    __table_args__ = (
        sa.CheckConstraint("quantity >= 0"),
        sa.CheckConstraint("amount >= 0"),
    )
