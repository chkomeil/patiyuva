import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class AnimalPhoto(Base):
    __tablename__ = "animal_photos"
    id: Mapped[int] = mapped_column(primary_key=True)
    animal_id: Mapped[str] = mapped_column(
        sa.ForeignKey("animals.id", ondelete="CASCADE")
    )
    url: Mapped[str] = mapped_column()
    alt: Mapped[str] = mapped_column()
    thumb_alt: Mapped[str | None] = mapped_column()
    position: Mapped[int] = mapped_column()
