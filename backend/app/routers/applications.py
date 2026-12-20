from fastapi import APIRouter, HTTPException

from app.core.security import DB, OptionalUser, token_for
from app.routers.sms import citizen_for_phone, consume_code
from app.schemas import Adoption, Contribution, Visit, Volunteer
from app.services.requests import submit

router = APIRouter()


@router.post("/adoption-applications", status_code=201)
def adoption(db: DB, user: OptionalUser, data: Adoption):
    return verified_submit(db, user, "adoption", data)


@router.post("/visit-requests", status_code=201)
def visit(db: DB, user: OptionalUser, data: Visit):
    return verified_submit(db, user, "visit", data)


@router.post("/volunteer/applications", status_code=201)
def volunteer(db: DB, user: OptionalUser, data: Volunteer):
    return verified_submit(db, user, "volunteer", data)


@router.post("/supports/{id}/contributions", status_code=201)
def contribution(db: DB, user: OptionalUser, id: str, data: Contribution):
    return verified_submit(db, user, "contribution", data, id)


def verified_submit(db, user, kind, data, campaign_id=None):
    if user:
        if user.role == "admin":
            raise HTTPException(403, "Yönetici hesabıyla başvuru yapılamaz.")
        return submit(db, user, kind, data, campaign_id)
    phone = data.donor_phone if kind == "contribution" else data.phone
    number = consume_code(db, phone, data.sms_code)
    actor = citizen_for_phone(db, number)
    result = submit(db, actor, kind, data, campaign_id)
    result["access_token"] = token_for(actor)
    return result
