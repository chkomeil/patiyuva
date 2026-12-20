import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class VolunteerShift(Base):
    __tablename__ = "volunteer_shifts"
    id: Mapped[str] = mapped_column(primary_key=True)
    label: Mapped[str] = mapped_column()
    time: Mapped[str] = mapped_column()
    quota: Mapped[int] = mapped_column()
    filled: Mapped[int] = mapped_column(default=0)
    position: Mapped[int] = mapped_column()
    __table_args__ = (
        sa.CheckConstraint("quota >= 1"),
        sa.CheckConstraint("filled >= 0"),
        sa.CheckConstraint("filled <= quota"),
    )
