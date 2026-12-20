from fastapi import APIRouter
from sqlalchemy import func, select

from app.core.security import DB, staff
from app.models import Animal, SiteSettings, StaffRequest, Support

router = APIRouter(prefix="/stats")


def count(db, model, *conditions):
    return db.scalar(select(func.count()).select_from(model).where(*conditions))


@router.get("/public")
def public(db: DB):
    return {
        "waiting_count": count(db, Animal, Animal.status != "adopted"),
        "adoption_count": count(db, Animal, Animal.status == "adopted")
        + count(
            db,
            StaffRequest,
            StaffRequest.type == "adoption",
            StaffRequest.status == "Onaylandı",
        ),
        "monthly_adoptions": db.scalar(select(SiteSettings.monthly_adoptions)) or 0,
    }


@router.get("/dashboard", dependencies=[staff])
def dashboard(db: DB):
    c = db.scalar(select(Support).where(Support.is_featured))
    return {
        "pending_requests": count(db, StaffRequest, StaffRequest.status == "Beklemede"),
        "active_animals": count(db, Animal, Animal.status != "adopted"),
        "featured_animal_name": db.scalar(
            select(Animal.name).where(Animal.is_featured)
        ),
        "featured_campaign_percent": min(
            100, int(c.collected_amount * 100 / c.target_amount + 0.5)
        )
        if c
        else 0,
        "featured_campaign_title": c.title if c else None,
    }
