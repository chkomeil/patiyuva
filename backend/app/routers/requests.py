from fastapi import APIRouter

from app.core.security import DB, admin, staff
from app.enums import RequestType
from app.models import StaffRequest, Support, User
from app.schemas import Resolve
from app.services.common import Paging, get
from app.services.requests import newest_first, panel, resolve

router = APIRouter(prefix="/requests", dependencies=[staff])


@router.get("")
def requests(
    db: DB, page: Paging, type: RequestType | None = None, status: str | None = None
):
    q = newest_first()
    if type:
        q = q.where(StaffRequest.type == type)
    if status:
        q = q.where(StaffRequest.status == status)
    return [panel(row) for row in page.rows(db, q)]


@router.get("/{id}")
def request_detail(db: DB, id: str):
    row = get(db, StaffRequest, id)
    return {
        **panel(row),
        "phone": row.phone,
        "role_id": row.role_id,
        "shift_id": row.shift_id,
        "reply_author": row.reply_author,
        "replied_at": row.replied_at,
        "public_details": row.public_details,
        "public_note": row.public_note,
        "note_animal_ids": row.note_animal_ids,
    }


@router.patch("/{id}/resolve")
def answer(db: DB, id: str, data: Resolve, user: User = staff):
    return resolve(db, id, data, user)


@router.delete("/{id}", dependencies=[admin], status_code=204)
def delete_request(db: DB, id: str):
    row = get(db, StaffRequest, id, lock=True)
    if row.type == "contribution" and row.counted and row.campaign_id:
        campaign = get(db, Support, row.campaign_id, lock=True)
        campaign.collected_amount = max(0, campaign.collected_amount - row.quantity)
    db.delete(row)
    db.commit()
