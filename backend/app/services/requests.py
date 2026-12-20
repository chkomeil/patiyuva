from datetime import UTC, datetime

from fastapi import HTTPException
from sqlalchemy import Sequence, func, select

from app.models import Animal, StaffRequest, Support, VolunteerRole, VolunteerShift
from app.services.common import get, save
from app.utils.phone import normalize_phone
from app.utils.turkish import short_date

PREFIX = {"adoption": "TAL", "volunteer": "GNL", "visit": "ZYR", "contribution": "KTK"}
STATUSES = {
    "adoption": ["Beklemede", "Onaylandı", "Randevu Verildi", "Reddedildi"],
    "volunteer": ["Beklemede", "Onaylandı", "Reddedildi"],
    "visit": ["Beklemede", "Randevu Verildi", "Reddedildi"],
    "contribution": ["Beklemede", "Teslim Alındı", "İptal Edildi"],
}


def owned_requests(user_id, phone):
    return (StaffRequest.user_id == user_id) | (
        StaffRequest.user_id.is_(None) & (StaffRequest.phone_normalized == phone)
    )


def newest_first():
    # A coarse system clock can give consecutive submissions identical timestamps.
    number = func.substr(StaffRequest.id, 5)
    return select(StaffRequest).order_by(
        StaffRequest.created_at.desc(),
        func.length(number).desc(),
        number.desc(),
        StaffRequest.id,
    )


def highest(db):
    ids = db.scalars(select(StaffRequest.id))
    return max(
        [9099]
        + [
            int(i.split("-")[1])
            for i in ids
            if i.count("-") == 1
            and i.split("-")[0] in PREFIX.values()
            and i.split("-")[1].isdigit()
        ]
    )


def submit(db, user, kind, data, campaign_id=None):
    values = data.model_dump(mode="json")
    animal_id = values.pop("animal_id", None)
    role_id = values.pop("role_id", None)
    shift_id = values.pop("shift_id", None)
    quantity = values.pop("quantity", 0)
    amount = 0
    if kind == "contribution":
        campaign = get(db, Support, campaign_id)
        if campaign.status != "published":
            raise HTTPException(409, "Kampanya yayında değil.")
        name = values.pop("donor_name")
        phone = values.pop("donor_phone") or ""
        email = values.pop("donor_email")
        amount = quantity * campaign.unit_price
        target = f"{campaign.title} — {quantity} {campaign.unit}"
        if campaign.unit_size_kg:
            kg = quantity * campaign.unit_size_kg
            target += f" ({int(kg) if kg.is_integer() else kg} kg)"
    else:
        name = values.pop("name" if kind == "adoption" else "full_name")
        phone = values.pop("phone")
        email = values.pop("email")
        animal = get(db, Animal, animal_id) if animal_id else None
        if animal:
            animal_id = animal.id
        if kind == "adoption":
            if animal.status == "adopted":
                raise HTTPException(409, "Bu dostumuz yuvasına kavuştu.")
            target = f"{animal.name} ({animal.breed})"
        elif kind == "visit":
            target = (
                f"{animal.name} ile Tanışma Ziyareti" if animal else "Barınak Ziyareti"
            )
        else:
            target = f"{get(db, VolunteerRole, role_id).title} • {get(db, VolunteerShift, shift_id).label}"
    name = name.strip()
    anonymous = kind == "contribution" and data.anonymous
    if user and user.role == "citizen":
        phone = user.phone
        if user.full_name.strip() and user.full_name != "Vatandaş":
            name = user.full_name.strip()
        elif name:
            user.full_name = user.title = name
        if user.contact_email:
            email = user.contact_email
        elif email:
            user.contact_email = email
    if anonymous:
        name = "İsimsiz Destekçi"
    elif not name:
        raise HTTPException(422, "Ad soyad gerekli.")
    n = (
        db.scalar(Sequence("request_number_seq").next_value())
        if db.bind.dialect.name == "postgresql"
        else highest(db) + 1
    )
    row = StaffRequest(
        id=f"{PREFIX[kind]}-{n}",
        type=kind,
        applicant=name,
        phone=phone,
        phone_normalized=normalize_phone(phone),
        email=email,
        animal_id=animal_id,
        campaign_id=campaign_id,
        role_id=role_id,
        shift_id=shift_id,
        quantity=quantity,
        amount=amount,
        target=target,
        status="Beklemede",
        details=values,
        user_id=user.id if user else None,
        created_at=datetime.now(UTC),
    )
    save(db, row)
    result = {
        "id": row.id,
        "status": row.status,
        "date_label": short_date(row.created_at),
        "target": target,
    }
    if campaign_id:
        result["amount"] = amount
    return result


def panel(row):
    result = {
        key: getattr(row, key)
        for key in (
            "id",
            "type",
            "applicant",
            "animal_id",
            "target",
            "campaign_id",
            "quantity",
            "status",
            "reply",
            "counted",
            "email",
            "amount",
            "details",
            "created_at",
        )
    }
    return dict(
        **result,
        phone=row.phone or row.email or "",
        date_label=short_date(row.created_at),
    )


def resolve(db, id, data, user):
    row = get(db, StaffRequest, id, lock=True)
    if data.status not in STATUSES[row.type]:
        raise HTTPException(422, "Talep durumu geçersiz.")
    row.status = data.status
    row.reply = data.reply.strip()
    row.reply_author = user.title
    row.replied_at = datetime.now(UTC)
    row.public_status_label = row.public_status_icon = row.public_status_tone = (
        row.public_note
    ) = None
    if row.type == "contribution" and row.campaign_id:
        counted = data.status == "Teslim Alındı"
        if counted != row.counted:
            campaign = get(db, Support, row.campaign_id, lock=True)
            campaign.collected_amount = max(
                0,
                campaign.collected_amount
                + (row.quantity if counted else -row.quantity),
            )
            row.counted = counted
    return panel(save(db, row))
