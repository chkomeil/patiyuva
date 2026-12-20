from fastapi import APIRouter

from app.core.security import DB, vet
from app.models import Animal, MedicalRecord
from app.schemas import MedicalRecordCreate, MedicalRecordRead, MedicalRecordUpdate
from app.services.common import Paging, assign, get, save

router = APIRouter()


@router.get("/animals/{id}/medical-records", response_model=list[MedicalRecordRead])
def records(db: DB, id: str, page: Paging):
    return page.items(get(db, Animal, id).vaccinations)


@router.post(
    "/animals/{id}/medical-records",
    dependencies=[vet],
    response_model=MedicalRecordRead,
    status_code=201,
)
def add(db: DB, id: str, data: MedicalRecordCreate):
    a = get(db, Animal, id, lock=True)
    pos = max((x.position for x in a.vaccinations), default=-1) + 1
    n = pos + 1
    while db.get(MedicalRecord, f"{a.id}-mr-{n}"):
        n += 1
    return save(
        db,
        MedicalRecord(
            id=f"{a.id}-mr-{n}", position=pos, animal_id=a.id, **data.model_dump()
        ),
    )


@router.patch(
    "/medical-records/{id}", dependencies=[vet], response_model=MedicalRecordRead
)
def edit(db: DB, id: str, data: MedicalRecordUpdate):
    return save(
        db, assign(get(db, MedicalRecord, id), data.model_dump(exclude_unset=True))
    )


@router.delete("/medical-records/{id}", dependencies=[vet], status_code=204)
def delete(db: DB, id: str):
    db.delete(get(db, MedicalRecord, id))
    db.commit()
