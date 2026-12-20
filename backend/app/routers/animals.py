from fastapi import APIRouter, HTTPException
from pydantic import TypeAdapter, ValidationError
from sqlalchemy import cast, func, select
from sqlalchemy.dialects.postgresql import JSONB

from app import models as m
from app import schemas as s
from app.core.security import DB, staff
from app.enums import AgeGroup, AnimalStatus, Lifestyle, Species
from app.models import Animal
from app.schemas import AnimalRead
from app.services import catalog
from app.services.common import Paging, get
from app.utils.turkish import tr_lower

router = APIRouter()


@router.get("/animals", response_model=list[AnimalRead])
def animals(
    db: DB,
    page: Paging,
    species: Species | None = None,
    status: str | None = None,
    age_group: AgeGroup | None = None,
    lifestyle: Lifestyle | None = None,
    shelter_id: str | None = None,
    q: str = "",
    featured: bool | None = None,
    include_adopted: bool = False,
):
    query = select(Animal).order_by(Animal.position)
    if status is not None:
        try:
            statuses = TypeAdapter(list[AnimalStatus]).validate_python(
                status.split(",")
            )
        except ValidationError:
            raise HTTPException(422, "Geçersiz hayvan durumu.")
        query = query.where(Animal.status.in_(statuses))
    elif not include_adopted:
        query = query.where(Animal.status != "adopted")
    if species:
        query = query.where(Animal.species == species)
    if featured is not None:
        query = query.where(Animal.is_featured == featured)
    if shelter_id is not None:
        query = query.where(Animal.shelter_id == (shelter_id or None))
    if q:
        query = query.where(
            Animal.search_text.contains(tr_lower(q.strip()), autoescape=True)
        )
    if age_group:
        age = Animal.age_months
        query = query.where(
            {"young": age <= 12, "adult": age.between(13, 47), "senior": age >= 48}[
                age_group
            ]
        )
    if lifestyle:
        if db.bind.dialect.name == "postgresql":
            query = query.where(cast(Animal.lifestyles, JSONB).contains([lifestyle]))
        else:
            items = func.json_each(Animal.lifestyles).table_valued("value")
            query = query.where(
                select(items.c.value).where(items.c.value == lifestyle).exists()
            )
    return page.rows(db, query)


@router.get("/animals/featured", response_model=AnimalRead)
def featured(db: DB):
    row = db.scalar(select(Animal).where(Animal.is_featured))
    if not row:
        raise HTTPException(404, "Hayvan bulunamadı.")
    return row


@router.get("/animals/{id}", response_model=AnimalRead)
def animal(db: DB, id: str):
    return get(db, Animal, id)


@router.post(
    "/animals", dependencies=[staff], response_model=s.AnimalRead, status_code=201
)
def create_animals(db: DB, data: s.AnimalCreate):
    return catalog.write(db, m.Animal, data)


@router.patch("/animals/{id}", dependencies=[staff], response_model=s.AnimalRead)
def update_animals(db: DB, id: str, data: s.AnimalUpdate):
    return catalog.write(db, m.Animal, data, id)


@router.delete("/animals/{id}", dependencies=[staff], status_code=204)
def delete_animals(db: DB, id: str):
    catalog.remove(db, m.Animal, id)


@router.post("/animals/{id}/feature", dependencies=[staff], response_model=s.AnimalRead)
def feature_animals(db: DB, id: str):
    return catalog.feature(db, m.Animal, id)
