from fastapi import APIRouter
from sqlalchemy import select

from app import models as m
from app import schemas as s
from app.core.security import DB, staff
from app.services import catalog
from app.services.common import Paging, assign, get, save

router = APIRouter()


@router.get("/happy-tails", response_model=list[s.HappyTailRead])
def list_happy_tails(db: DB, page: Paging):
    return page.rows(db, select(m.HappyTail).order_by(m.HappyTail.position))


@router.post(
    "/happy-tails",
    dependencies=[staff],
    response_model=s.HappyTailRead,
    status_code=201,
)
def create_happy_tails(db: DB, data: s.HappyTailCreate):
    return catalog.write(db, m.HappyTail, data)


@router.patch("/happy-tails/{id}", dependencies=[staff], response_model=s.HappyTailRead)
def update_happy_tails(db: DB, id: str, data: s.HappyTailUpdate):
    return catalog.write(db, m.HappyTail, data, id)


@router.delete("/happy-tails/{id}", dependencies=[staff], status_code=204)
def delete_happy_tails(db: DB, id: str):
    catalog.remove(db, m.HappyTail, id)


@router.get("/site/settings", response_model=s.SiteSettingsRead)
def settings(db: DB):
    return get(db, m.SiteSettings, 1)


@router.put("/site/settings", dependencies=[staff], response_model=s.SiteSettingsRead)
def change_settings(db: DB, data: s.SiteSettingsCreate):
    return save(
        db,
        assign(
            db.get(m.SiteSettings, 1) or m.SiteSettings(id=1),
            {
                k: v.strip() if isinstance(v, str) else v
                for k, v in data.model_dump().items()
            },
        ),
    )


@router.get("/site/weekly-story", response_model=s.WeeklyStoryRead)
def story(db: DB):
    return get(db, m.WeeklyStory, 1)


@router.put(
    "/site/weekly-story", dependencies=[staff], response_model=s.WeeklyStoryRead
)
def change_story(db: DB, data: s.WeeklyStoryUpdate):
    values = data.model_dump(exclude_unset=True)
    if values.get("animal_id") == "":
        values["animal_id"] = None
    return save(db, assign(db.get(m.WeeklyStory, 1) or m.WeeklyStory(id=1), values))
