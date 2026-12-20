from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class HappyTail(Base):
    __tablename__ = "happy_tails"
    id: Mapped[str] = mapped_column(primary_key=True)
    animal_name: Mapped[str] = mapped_column()
    family: Mapped[str] = mapped_column()
    photo: Mapped[str] = mapped_column()
    adopted_when: Mapped[str] = mapped_column(default="")
    quote: Mapped[str] = mapped_column(default="")
    position: Mapped[int] = mapped_column()
