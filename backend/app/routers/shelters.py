from math import asin, cos, radians, sin, sqrt

from fastapi import APIRouter, Query, Response
from sqlalchemy import select

from app import models as m
from app import schemas as s
from app.core.security import DB, staff
from app.models import Shelter
from app.schemas import ShelterRead
from app.services import catalog
from app.services.common import Paging, get

router = APIRouter()


def distance(lat, lng, s):
    dlat, dlng = radians(lat - s.lat), radians(lng - s.lng)
    a = (
        sin(dlat / 2) ** 2
        + cos(radians(lat)) * cos(radians(s.lat)) * sin(dlng / 2) ** 2
    )
    return 12742 * asin(sqrt(min(a, 1)))


@router.get("/shelters/nearest")
def nearest(
    db: DB,
    response: Response,
    lat: float = Query(ge=-90, le=90),
    lng: float = Query(ge=-180, le=180),
    limit: int = Query(1, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    rows = [
        {"shelter": ShelterRead.model_validate(s), "distance_km": distance(lat, lng, s)}
        for s in db.scalars(select(Shelter))
    ]
    return Paging(response, limit, offset).items(
        sorted(rows, key=lambda x: x["distance_km"])
    )


@router.get("/shelters/export", dependencies=[staff])
def export(db: DB, response: Response, page: Paging):
    response.headers["Content-Disposition"] = "attachment; filename=barinaklar.json"
    return [
        ShelterRead.model_validate(s).model_dump(exclude={"phone"})
        for s in page.rows(db, select(Shelter).order_by(Shelter.position))
    ]


@router.get("/shelters/{id}", response_model=ShelterRead)
def shelter(db: DB, id: str):
    return get(db, Shelter, id)


@router.get("/shelters", response_model=list[s.ShelterRead])
def list_shelters(db: DB, page: Paging):
    return page.rows(db, select(m.Shelter).order_by(m.Shelter.position))


@router.post(
    "/shelters", dependencies=[staff], response_model=s.ShelterRead, status_code=201
)
def create_shelters(db: DB, data: s.ShelterCreate):
    return catalog.write(db, m.Shelter, data)


@router.patch("/shelters/{id}", dependencies=[staff], response_model=s.ShelterRead)
def update_shelters(db: DB, id: str, data: s.ShelterUpdate):
    return catalog.write(db, m.Shelter, data, id)


@router.delete("/shelters/{id}", dependencies=[staff], status_code=204)
def delete_shelters(db: DB, id: str):
    catalog.remove(db, m.Shelter, id)
