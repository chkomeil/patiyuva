from fastapi import HTTPException
from sqlalchemy import func, select

from app.models import (
    Animal,
    AnimalPhoto,
    HappyTail,
    Shelter,
    Support,
    VolunteerRole,
    VolunteerShift,
)
from app.services.common import assign, get, save
from app.services.featured import clear_feature
from app.services.search import search_text
from app.utils.turkish import slugify


def prepare_animal(db, a):
    if not a.code:
        a.code = "PY-" + a.id.upper()
    if not a.shelter_id:
        a.shelter_id = None
    elif not a.location_label:
        a.location_label = get(db, Shelter, a.shelter_id).name
    if not a.story:
        a.story = [a.description]
    if not a.card_tags:
        a.card_tags = a.traits[:2]
    if a.alert_tag and a.alert_tag not in a.card_tags:
        raise HTTPException(422, "Uyarı kart etiketlerinde olmalı.")
    if not a.health_badges:
        badges = []
        if a.vaccine_status == "complete":
            badges.append({"icon": "verified", "tone": "olive", "label": "Aşıları Tam"})
        if a.is_neutered:
            badges.append(
                {
                    "icon": "medical_services",
                    "tone": "olive",
                    "label": "Kısırlaştırılmış",
                }
            )
        a.health_badges = badges
    a.search_text = search_text(a)


def write(db, model, data, id=None):
    new = id is None
    values = data.model_dump(exclude_unset=not new)
    if new:
        label = next(
            values[k] for k in ("name", "title", "label", "animal_name") if k in values
        )
        key = values.pop("id") or slugify(label)
        if (
            key in ("featured", "nearest", "export")
            or db.get(model, key)
            or model is Animal
            and db.scalar(select(Animal.id).where(func.lower(Animal.id) == key.lower()))
        ):
            raise HTTPException(409, "Bu kimlik kullanılıyor.")
        front = model in (Animal, Support, HappyTail)
        edge = db.scalar(select((func.min if front else func.max)(model.position))) or 0
        row = model(id=key, position=edge + (-1 if front else 1))
    else:
        row = get(db, model, id, lock=True)
    if values.get("is_featured"):
        clear_feature(db, model)
    if "photos" in values:
        values["photos"] = [
            AnimalPhoto(**photo, position=i) for i, photo in enumerate(values["photos"])
        ]
    with db.no_autoflush:
        assign(row, values)
        if model is Animal:
            prepare_animal(db, row)
        elif model is Support:
            if not row.code:
                nums = [
                    int(code[3:])
                    for code in db.scalars(select(Support.code))
                    if code.startswith("KD-") and code[3:].isdigit()
                ]
                row.code = f"KD-{max(nums, default=0) + 1:02d}"
            row.deadline = row.deadline or None
            row.animal_id = row.animal_id or None
            row.collected_amount = max(0, min(row.target_amount, row.collected_amount))
        elif model is Shelter and not (35 < row.lat < 43 and 25 < row.lng < 45):
            raise HTTPException(422, "Konum Türkiye sınırları içinde değil.")
        elif model is VolunteerRole and not row.summary_label.strip():
            row.summary_label = row.title
        elif model is VolunteerShift:
            row.filled = max(0, min(row.quota, row.filled))
    return save(db, row)


def remove(db, model, id):
    row = get(db, model, id, lock=True)
    db.delete(row)
    if model is Animal and row.is_featured:
        db.flush()
        first = db.scalar(select(Animal).order_by(Animal.position))
        if first:
            first.is_featured = True
    db.commit()


def feature(db, model, id):
    row = get(db, model, id)
    clear_feature(db, model)
    row.is_featured = True
    return save(db, row)


def adjust(db, model, id, delta):
    row = get(db, model, id, lock=True)
    if model is Support:
        row.collected_amount = max(
            0, min(row.target_amount, row.collected_amount + delta)
        )
    else:
        row.filled = max(0, min(row.quota, row.filled + delta))
    return save(db, row)
