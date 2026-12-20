import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class SiteSettings(Base):
    __tablename__ = "site_settings"
    id: Mapped[int] = mapped_column(primary_key=True)
    weekday_hours: Mapped[str] = mapped_column()
    weekend_hours: Mapped[str] = mapped_column()
    visit_note: Mapped[str] = mapped_column()
    monthly_adoptions: Mapped[int] = mapped_column()
    __table_args__ = (
        sa.CheckConstraint("monthly_adoptions >= 0"),
        sa.CheckConstraint("id=1"),
    )
