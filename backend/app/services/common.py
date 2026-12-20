from typing import Annotated

from fastapi import Depends, HTTPException, Query, Response
from sqlalchemy import func, select

from app.models import Animal


def get(db, model, id, lock=False):
    condition = (
        func.lower(model.id) == id.lower() if model is Animal else model.id == id
    )
    query = select(model).where(condition)
    row = db.scalar(query.with_for_update() if lock else query)
    if row is None:
        raise HTTPException(
            404, "Hayvan bulunamadı." if model is Animal else "Kayıt bulunamadı."
        )
    return row


class Page:
    def __init__(
        self,
        response: Response,
        limit: int | None = Query(None, ge=1, le=200),
        offset: int = Query(0, ge=0),
    ):
        self.response = response
        self.limit = limit
        self.offset = offset

    def rows(self, db, query):
        self.response.headers["X-Total-Count"] = str(
            db.scalar(select(func.count()).select_from(query.order_by(None).subquery()))
        )
        return db.scalars(query.offset(self.offset).limit(self.limit)).all()

    def items(self, rows):
        self.response.headers["X-Total-Count"] = str(len(rows))
        return rows[self.offset :][: self.limit]


Paging = Annotated[Page, Depends()]


def assign(row, values):
    for key, value in values.items():
        setattr(row, key, value)
    return row


def save(db, row):
    db.add(row)
    db.commit()
    return row
