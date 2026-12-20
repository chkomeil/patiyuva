from typing import Literal

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app import models as m
from app import schemas as s
from app.core.security import DB, STAFF_ROLES, OptionalUser, staff
from app.enums import SupportStatus, SupportType, Urgency
from app.models import Support
from app.schemas import SupportRead
from app.services import catalog
from app.services.common import Paging, get

router = APIRouter()


def authorize(user, status):
    if status != "published" and (not user or user.role not in STAFF_ROLES):
        raise HTTPException(403, "Yetkiniz yok.")


@router.get("/supports", response_model=list[SupportRead])
def supports(
    db: DB,
    page: Paging,
    user: OptionalUser,
    status: SupportStatus | Literal["all"] = "published",
    urgency: Urgency | None = None,
    support_type: SupportType | None = None,
    featured: bool | None = None,
):
    authorize(user, status)
    query = select(Support).order_by(Support.position)
    if status != "all":
        query = query.where(Support.status == status)
    if urgency:
        query = query.where(Support.urgency == urgency)
    if support_type:
        query = query.where(Support.support_type == support_type)
    if featured is not None:
        query = query.where(Support.is_featured == featured)
    return page.rows(db, query)


@router.get("/supports/featured", response_model=SupportRead)
def featured(db: DB):
    row = db.scalar(
        select(Support)
        .where(Support.status == "published")
        .order_by(Support.is_featured.desc(), Support.position)
    )
    if not row:
        raise HTTPException(404, "Kampanya bulunamadı.")
    return row


@router.get("/supports/{id}", response_model=SupportRead)
def support(db: DB, id: str, user: OptionalUser):
    row = get(db, Support, id)
    authorize(user, row.status)
    return row


@router.post(
    "/supports", dependencies=[staff], response_model=s.SupportRead, status_code=201
)
def create_supports(db: DB, data: s.SupportCreate):
    return catalog.write(db, m.Support, data)


@router.patch("/supports/{id}", dependencies=[staff], response_model=s.SupportRead)
def update_supports(db: DB, id: str, data: s.SupportUpdate):
    return catalog.write(db, m.Support, data, id)


@router.delete("/supports/{id}", dependencies=[staff], status_code=204)
def delete_supports(db: DB, id: str):
    catalog.remove(db, m.Support, id)


@router.post(
    "/supports/{id}/feature", dependencies=[staff], response_model=s.SupportRead
)
def feature_supports(db: DB, id: str):
    return catalog.feature(db, m.Support, id)


@router.post(
    "/supports/{id}/adjust", dependencies=[staff], response_model=s.SupportRead
)
def adjust_supports(db: DB, id: str, data: s.Delta):
    return catalog.adjust(db, m.Support, id, data.delta)
