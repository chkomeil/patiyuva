from datetime import date

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class MedicalRecord(Base):
    __tablename__ = "medical_records"
    id: Mapped[str] = mapped_column(primary_key=True)
    animal_id: Mapped[str] = mapped_column(
        sa.ForeignKey("animals.id", ondelete="CASCADE")
    )
    record_type: Mapped[str] = mapped_column(
        sa.Enum(
            "vaccination",
            "surgery",
            "microchip",
            "checkup",
            "treatment",
            name="medicalrecordtype",
            native_enum=False,
            create_constraint=True,
        )
    )
    title: Mapped[str] = mapped_column()
    notes: Mapped[str] = mapped_column(default="")
    date_administered: Mapped[date] = mapped_column()
    next_due_date: Mapped[date | None] = mapped_column()
    position: Mapped[int] = mapped_column()
