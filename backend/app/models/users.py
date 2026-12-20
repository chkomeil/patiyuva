from datetime import datetime

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column()
    email: Mapped[str] = mapped_column(unique=True)
    contact_email: Mapped[str | None] = mapped_column()
    staff_no: Mapped[str | None] = mapped_column(unique=True)
    phone: Mapped[str | None] = mapped_column()
    role: Mapped[str] = mapped_column(
        sa.Enum(
            "citizen",
            "staff",
            "vet",
            "admin",
            name="userrole",
            native_enum=False,
            create_constraint=True,
        )
    )
    title: Mapped[str] = mapped_column()
    password_hash: Mapped[str] = mapped_column()
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), default=sa.func.now()
    )
