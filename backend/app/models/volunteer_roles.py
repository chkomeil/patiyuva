from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class VolunteerRole(Base):
    __tablename__ = "volunteer_roles"
    id: Mapped[str] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column()
    description: Mapped[str] = mapped_column()
    icon: Mapped[str] = mapped_column()
    summary_label: Mapped[str] = mapped_column(default="")
    position: Mapped[int] = mapped_column()
