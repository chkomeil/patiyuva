from collections import deque
from threading import Lock
from time import monotonic
from fastapi import APIRouter, Request, HTTPException
from sqlalchemy import select
from app.core.security import DB, Current
from app.models import StaffRequest as R
from app.services.common import Paging
from app.services.tracking import tracking
from app.utils.phone import normalize_phone

router = APIRouter()
attempts = {}
lock = Lock()


def limit_ip(ip):
    with lock:
        now = monotonic()
        for key in list(attempts):
            if attempts[key][-1] <= now - 60:
                del attempts[key]
        times = attempts.setdefault(ip, deque())
        while times and times[0] <= now - 60:
            times.popleft()
        if len(times) >= 20:
            raise HTTPException(
                429, "Çok fazla deneme, lütfen biraz sonra tekrar deneyin."
            )
        times.append(now)


from app.enums import TrackingCategory


def records(db, page, condition, category=None):
    q = select(R).where(condition).order_by(R.created_at.desc(), R.id)
    if category:
        q = q.where(R.type == ("contribution" if category == "donation" else category))
    return [tracking(db, row) for row in page.rows(db, q)]


@router.get("/tracking")
def lookup(
    db: DB,
    page: Paging,
    request: Request,
    phone: str,
    category: TrackingCategory | None = None,
):
    limit_ip(request.client.host if request.client else "unknown")
    number = normalize_phone(phone)
    return (
        records(db, page, R.phone_normalized == number, category)
        if number
        else page.items([])
    )


@router.get("/me/requests")
def mine(db: DB, page: Paging, user: Current):
    condition = R.user_id == user.id
    number = normalize_phone(user.phone)
    if number:
        condition = condition | (R.phone_normalized == number)
    return records(db, page, condition)
