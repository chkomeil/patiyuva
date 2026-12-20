from fastapi import APIRouter
from sqlalchemy import select

from app import models as m
from app import schemas as s
from app.core.security import DB, staff
from app.services import catalog
from app.services.common import Paging

router = APIRouter()


@router.get("/volunteer/roles", response_model=list[s.VolunteerRoleRead])
def list_volunteer_roles(db: DB, page: Paging):
    return page.rows(db, select(m.VolunteerRole).order_by(m.VolunteerRole.position))


@router.post(
    "/volunteer/roles",
    dependencies=[staff],
    response_model=s.VolunteerRoleRead,
    status_code=201,
)
def create_volunteer_roles(db: DB, data: s.VolunteerRoleCreate):
    return catalog.write(db, m.VolunteerRole, data)


@router.patch(
    "/volunteer/roles/{id}", dependencies=[staff], response_model=s.VolunteerRoleRead
)
def update_volunteer_roles(db: DB, id: str, data: s.VolunteerRoleUpdate):
    return catalog.write(db, m.VolunteerRole, data, id)


@router.delete("/volunteer/roles/{id}", dependencies=[staff], status_code=204)
def delete_volunteer_roles(db: DB, id: str):
    catalog.remove(db, m.VolunteerRole, id)


@router.get("/volunteer/shifts", response_model=list[s.VolunteerShiftRead])
def list_volunteer_shifts(db: DB, page: Paging):
    return page.rows(db, select(m.VolunteerShift).order_by(m.VolunteerShift.position))


@router.post(
    "/volunteer/shifts",
    dependencies=[staff],
    response_model=s.VolunteerShiftRead,
    status_code=201,
)
def create_volunteer_shifts(db: DB, data: s.VolunteerShiftCreate):
    return catalog.write(db, m.VolunteerShift, data)


@router.patch(
    "/volunteer/shifts/{id}", dependencies=[staff], response_model=s.VolunteerShiftRead
)
def update_volunteer_shifts(db: DB, id: str, data: s.VolunteerShiftUpdate):
    return catalog.write(db, m.VolunteerShift, data, id)


@router.delete("/volunteer/shifts/{id}", dependencies=[staff], status_code=204)
def delete_volunteer_shifts(db: DB, id: str):
    catalog.remove(db, m.VolunteerShift, id)


@router.post(
    "/volunteer/shifts/{id}/adjust",
    dependencies=[staff],
    response_model=s.VolunteerShiftRead,
)
def adjust_volunteer_shifts(db: DB, id: str, data: s.Delta):
    return catalog.adjust(db, m.VolunteerShift, id, data.delta)
