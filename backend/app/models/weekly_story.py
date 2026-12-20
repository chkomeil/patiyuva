import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class WeeklyStory(Base):
    __tablename__ = "weekly_story"
    id: Mapped[int] = mapped_column(primary_key=True)
    animal_id: Mapped[str | None] = mapped_column(
        sa.ForeignKey("animals.id", ondelete="SET NULL")
    )
    title: Mapped[str] = mapped_column(default="")
    summary: Mapped[str] = mapped_column(default="")
    note: Mapped[str] = mapped_column(default="")
    author: Mapped[str] = mapped_column(default="")
    badges: Mapped[list] = mapped_column(
        sa.JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql"),
        default=list,
    )
    __table_args__ = (sa.CheckConstraint("id=1"),)
