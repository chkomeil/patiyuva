import argparse
from datetime import UTC, date, datetime

from sqlalchemy import delete, func, select

from app import models as m
from app.core.config import settings
from app.core.security import passwords
from app.db import Base, SessionLocal
from app.services.featured import clear_feature
from app.services.requests import highest
from app.services.search import search_text
from app.utils.phone import normalize_phone
from app.utils.turkish import IST, LONG, SHORT
from seed_data import DATA

USERS = [
    (
        "admin",
        "admin",
        "Sistem Yöneticisi",
        "admin@patiyuva.bel.tr",
        "PY-0001",
        "Sistem Yöneticisi",
        None,
    ),
    (
        "elif",
        "vet",
        "Elif Aydın",
        "elif.aydin@patiyuva.bel.tr",
        "PY-1042",
        "Vet. Dr. Elif Aydın",
        None,
    ),
    (
        "selin",
        "staff",
        "Selin Kaya",
        "selin.kaya@patiyuva.bel.tr",
        "PY-2210",
        "Barınak Personeli Selin Kaya",
        None,
    ),
    (
        "vatandas",
        "citizen",
        "Örnek Vatandaş",
        "vatandas@ornek.com",
        None,
        "Örnek Vatandaş",
        "0532 480 19 24",
    ),
]


def instant(label):
    day, month, year = label.split()
    months = LONG if month in LONG else SHORT
    return datetime(
        int(year), months.index(month) + 1, int(day), 12, tzinfo=IST
    ).astimezone(UTC)


def seed_requests(db):
    for item in DATA["staffRequests"]:
        values = item.copy()
        created = instant(values.pop("date_label"))
        if values["reply"]:
            values.update(reply_author=USERS[1][5], replied_at=created)
        if values["type"] == "volunteer":
            values.update(role_id="yuruyus", shift_id="cmt-sabah")
        if values["campaign_id"]:
            values["amount"] = (
                values["quantity"] * db.get(m.Support, values["campaign_id"]).unit_price
            )
        db.merge(
            m.StaffRequest(
                **values,
                created_at=created,
                phone_normalized=normalize_phone(values["phone"]),
            )
        )
    for item in DATA["trackingRecords"]["05324801924"]:
        kind = item["category"]
        row = m.StaffRequest(
            id=item["id"],
            applicant=USERS[3][2],
            phone=USERS[3][-1],
            phone_normalized="05324801924",
            type=kind if kind != "donation" else "contribution",
            created_at=instant(item["date_label"]),
            status="Onaylandı",
            target=item.get("title", "Poyraz (Golden Kırması)"),
            details={"demo_date_label": item["date_label"]},
        )
        for key in (
            "status_label",
            "status_icon",
            "status_tone",
            "title",
            "details",
            "note",
        ):
            setattr(row, "public_" + key, item.get(key))
        if kind == "donation":
            row.campaign_id = "mama" if item["icon"] == "inventory_2" else "asi"
            row.quantity = 2
            row.amount = 2 * db.get(m.Support, row.campaign_id).unit_price
            row.counted = True
            row.status = "Teslim Alındı"
            row.note_animal_ids = item["note_animal_ids"]
        else:
            if kind == "volunteer":
                row.role_id, row.shift_id = "yuruyus", "cmt-sabah"
            else:
                row.animal_id = item["animal_id"]
            response = item["response"]
            row.reply_author = response["author"]
            row.reply = response["message"]
            day, clock = response["time"].split(" • ")
            hour, minute = map(int, clock.split(":"))
            row.replied_at = (
                instant(day + " 2026")
                .astimezone(IST)
                .replace(hour=hour, minute=minute)
                .astimezone(UTC)
            )
        db.merge(row)


def seed(db, reset=False):
    password = settings.seed_user_password
    if settings.environment == "production" and (reset or not password):
        raise SystemExit(
            "Üretimde sıfırlama yasaktır ve SEED_USER_PASSWORD zorunludur."
        )
    if reset:
        for table in reversed(Base.metadata.sorted_tables):
            db.execute(delete(table))
    for key, role, name, email, number, title, phone in USERS:
        user = db.get(m.User, "u-" + key)
        if not user:
            db.add(
                m.User(
                    id="u-" + key,
                    role=role,
                    full_name=name,
                    email=email,
                    contact_email=email if role == "citizen" else None,
                    staff_no=number,
                    title=title,
                    phone=phone,
                    password_hash=passwords.hash(password or "PatiYuva2026!"),
                )
            )
    clear_feature(db, m.Animal)
    clear_feature(db, m.Support)
    for model, key in [
        (m.Shelter, "shelters"),
        (m.VolunteerRole, "volunteerRoles"),
        (m.VolunteerShift, "volunteerShifts"),
        (m.HappyTail, "happyTails"),
        (m.Animal, "animals"),
        (m.Support, "supportNotifications"),
    ]:
        for pos, source in enumerate(DATA[key]):
            data = source.copy()
            if model is m.Animal:
                photos = data.pop("photos")
                records = data.pop("vaccinations")
                animal = m.Animal(position=pos, **data)
                animal.search_text = search_text(animal)
                animal.photos = [
                    m.AnimalPhoto(position=i, **p) for i, p in enumerate(photos)
                ]
                animal.vaccinations = [
                    m.MedicalRecord(
                        position=i,
                        **{
                            k: date.fromisoformat(v)
                            if k in ("date_administered", "next_due_date") and v
                            else v
                            for k, v in record.items()
                        },
                    )
                    for i, record in enumerate(records)
                ]
                db.merge(animal)
            else:
                if model is m.Support:
                    data["deadline"] = (
                        date.fromisoformat(data["deadline"])
                        if data["deadline"]
                        else None
                    )
                db.merge(model(position=pos, **data))
        db.flush()
    db.merge(m.WeeklyStory(id=1, **DATA["weeklyStory"]))
    db.merge(m.SiteSettings(id=1, **DATA["siteSettings"]))
    seed_requests(db)
    db.flush()
    if db.bind.dialect.name == "postgresql":
        db.scalar(select(func.setval("request_number_seq", highest(db) + 1, False)))
    db.commit()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--reset", action="store_true")
    args = parser.parse_args()
    with SessionLocal() as db:
        seed(db, args.reset)
    print("Başlangıç verileri yüklendi.")
