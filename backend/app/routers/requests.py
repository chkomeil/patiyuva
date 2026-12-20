from fastapi import APIRouter
from sqlalchemy import select
from app.core.security import DB, staff
from app.models import StaffRequest, User
from app.enums import RequestType
from app.schemas import Resolve
from app.services.common import get, Paging
from app.services.requests import resolve, panel

router = APIRouter(prefix="/requests", dependencies=[staff])


@router.get("")
def requests(
    db: DB, page: Paging, type: RequestType | None = None, status: str | None = None
):
    q = select(StaffRequest).order_by(StaffRequest.created_at.desc(), StaffRequest.id)
    if type:
        q = q.where(StaffRequest.type == type)
    if status:
        q = q.where(StaffRequest.status == status)
    return [panel(row) for row in page.rows(db, q)]


@router.get("/{id}")
def request_detail(db: DB, id: str):
    return panel(get(db, StaffRequest, id))


@router.patch("/{id}/resolve")
def answer(db: DB, id: str, data: Resolve, user: User = staff):
    return resolve(db, id, data, user)
