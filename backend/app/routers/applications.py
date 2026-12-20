from fastapi import APIRouter

from app.core.security import DB, OptionalUser
from app.schemas import Adoption, Contribution, Visit, Volunteer
from app.services.requests import submit

router = APIRouter()


@router.post("/adoption-applications", status_code=201)
def adoption(db: DB, user: OptionalUser, data: Adoption):
    return submit(db, user, "adoption", data)


@router.post("/visit-requests", status_code=201)
def visit(db: DB, user: OptionalUser, data: Visit):
    return submit(db, user, "visit", data)


@router.post("/volunteer/applications", status_code=201)
def volunteer(db: DB, user: OptionalUser, data: Volunteer):
    return submit(db, user, "volunteer", data)


@router.post("/supports/{id}/contributions", status_code=201)
def contribution(db: DB, user: OptionalUser, id: str, data: Contribution):
    return submit(db, user, "contribution", data, id)
