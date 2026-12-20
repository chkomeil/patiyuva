from app.models import Support, VolunteerRole, VolunteerShift
from app.utils.turkish import long_date, reply_time

ICONS = {
    "Beklemede": ("schedule", "pending"),
    "Onaylandı": ("check_circle", "success"),
    "Randevu Verildi": ("event_available", "success"),
    "Teslim Alındı": ("task_alt", "success"),
}
HOUSING = {
    "apartment": "Apartman dairesi",
    "garden": "Bahçeli ev",
    "detached": "Müstakil ev",
}
PETS = {"no": "Başka evcil hayvan yok", "yes": "Evde başka evcil hayvan var"}


def tracking(db, row):
    category = "donation" if row.type == "contribution" else row.type
    icon, tone = ICONS.get(row.status, ("cancel", "pending"))
    result = {
        "id": row.id,
        "category": category,
        "date_label": row.details.get("demo_date_label") or long_date(row.created_at),
        "status_label": row.public_status_label or row.status,
        "status_icon": row.public_status_icon or icon,
        "status_tone": row.public_status_tone or tone,
    }
    if category == "donation":
        campaign = db.get(Support, row.campaign_id) if row.campaign_id else None
        return dict(
            **result,
            icon="vaccines"
            if campaign and campaign.support_type == "medical"
            else "inventory_2",
            title=row.public_title or row.target,
            note_animal_ids=row.note_animal_ids,
            note=row.public_note or row.reply or "",
        )
    result["response"] = (
        {
            "author": row.reply_author,
            "time": reply_time(row.replied_at),
            "message": row.reply,
        }
        if row.reply
        else None
    )
    if category == "volunteer":
        role = db.get(VolunteerRole, row.role_id) if row.role_id else None
        shift = db.get(VolunteerShift, row.shift_id) if row.shift_id else None
        title = (
            f"{role.summary_label} — {shift.label}" if role and shift else row.target
        )
        details = f"Seçilen Vardiya: {shift.label} ({shift.time})" if shift else ""
        return dict(
            **result,
            title=row.public_title or title,
            details=row.public_details or details,
        )
    result["animal_id"] = row.animal_id or ""
    if category == "visit":
        return dict(**result, title=row.target, details=row.public_details or "")
    labels = [
        HOUSING.get(row.details.get("housing")),
        PETS.get(row.details.get("other_pets")),
    ]
    return dict(
        **result, details=row.public_details or " • ".join(filter(None, labels))
    )
