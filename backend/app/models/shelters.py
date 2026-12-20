from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Shelter(Base):
    __tablename__ = "shelters"
    id: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column()
    district: Mapped[str] = mapped_column()
    address: Mapped[str] = mapped_column()
    phone: Mapped[str] = mapped_column(default="")
    lat: Mapped[float] = mapped_column()
    lng: Mapped[float] = mapped_column()
    position: Mapped[int] = mapped_column()
