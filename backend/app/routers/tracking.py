from fastapi import APIRouter, HTTPException, Request

from app.core.security import DB, Current
from app.enums import TrackingCategory
from app.models import StaffRequest as R
from app.services.common import Paging
from app.services.limits import limit_ip
from app.services.requests import newest_first, owned_requests
from app.services.tracking import tracking
from app.utils.phone import normalize_phone

router = APIRouter()


def records(db, page, condition, category=None):
    q = newest_first().where(condition)
    if category:
        q = q.where(R.type == ("contribution" if category == "donation" else category))
    return [tracking(db, row) for row in page.rows(db, q)]


@router.get("/tracking")
def lookup(
    db: DB,
    page: Paging,
    request: Request,
    phone: str,
    user: Current,
    category: TrackingCategory | None = None,
):
    limit_ip(request.client.host if request.client else "unknown")
    number = normalize_phone(phone)
    if user.role == "citizen" and number != normalize_phone(user.phone):
        raise HTTPException(403, "Yalnızca kendi kayıtlarınızı görebilirsiniz.")
    return (
        records(
            db,
            page,
            owned_requests(user.id, number)
            if user.role == "citizen"
            else R.phone_normalized == number,
            category,
        )
        if number
        else page.items([])
    )


@router.get("/me/requests")
def mine(db: DB, page: Paging, user: Current):
    condition = R.user_id == user.id
    number = normalize_phone(user.phone)
    if number and user.role == "citizen":
        condition = owned_requests(user.id, number)
    rows = page.rows(db, newest_first().where(condition))
    result = []
    for row in rows:
        item = tracking(db, row)
        if row.type == "contribution":
            item["campaign_id"] = row.campaign_id
        result.append(item)
    return result
