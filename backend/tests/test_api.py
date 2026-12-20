from datetime import UTC, datetime
from io import BytesIO

from PIL import Image
from sqlalchemy import func, select

from app.models import Animal, AnimalPhoto, MedicalRecord, StaffRequest, User
from app.utils.phone import normalize_phone
from app.utils.turkish import long_date, reply_time, short_date, slugify, tr_lower
from seed import DATA, seed


def test_contract(client):
    rows = client.get("animals").json()
    assert rows == DATA["animals"]
    a = client.get("animals/POYRAZ").json()
    assert a == rows[0] and "breed_short" not in a and rows[1]["breed_short"] == "Tekir"
    assert a["vaccinations"][0]["next_due_date"] == "2027-11-14"
    assert (
        next(r for r in a["vaccinations"] if r["record_type"] == "surgery")[
            "next_due_date"
        ]
        is None
    )
    for path, key in [
        ("supports", "supportNotifications"),
        ("shelters", "shelters"),
        ("volunteer/roles", "volunteerRoles"),
        ("volunteer/shifts", "volunteerShifts"),
        ("happy-tails", "happyTails"),
        ("site/settings", "siteSettings"),
        ("site/weekly-story", "weeklyStory"),
    ]:
        assert client.get(path).json() == DATA[key]


def test_filters(client):
    for query, expected in [
        ("species=cat", "tarcin mavis zeytin"),
        ("age_group=young", "tarcin lokum"),
        ("status=under_treatment", "mavis boncuk"),
        ("lifestyle=bahce", "poyraz lokum boncuk"),
        ("q=KEDİ", "tarcin mavis zeytin"),
        ("q=tekir", "tarcin"),
        ("featured=false", "poyraz tarcin mavis lokum zeytin boncuk"),
    ]:
        result = client.get("animals?" + query)
        assert [a["id"] for a in result.json()] == expected.split()
        assert int(result.headers["X-Total-Count"]) == len(expected.split())
    assert client.get("animals?limit=1").headers["X-Total-Count"] == "7"


def test_feature(client, auth):
    assert client.get("animals/featured").json()["id"] == "pamuk"
    assert client.post("animals/tarcin/feature", headers=auth()).is_success
    assert [a["id"] for a in client.get("animals?featured=true").json()] == ["tarcin"]
    assert client.delete("animals/tarcin", headers=auth()).status_code == 204
    assert client.get("animals/featured").json()["id"] == "poyraz"


def test_roles(client, auth):
    animal = {
        "name": "Fındık",
        "species": "dog",
        "gender": "male",
        "breed": "Test",
        "age_months": 4,
        "status": "available",
    }
    for headers, status in [({}, 401), (auth("citizen"), 403), (auth(), 201)]:
        result = client.post("animals", headers=headers, json=animal)
        assert result.status_code == status, result.text
    assert result.json()["id"].startswith("findik-")
    for role, status in [("staff", 403), ("vet", 201)]:
        assert (
            client.post(
                "animals/poyraz/medical-records",
                headers=auth(role),
                json={
                    "record_type": "checkup",
                    "title": "Test",
                    "date_administered": "2026-12-21",
                },
            ).status_code
            == status
        )


def test_login(client, auth):
    for name in ["PY-1042", "ELIF.AYDIN@patiyuva.bel.tr"]:
        result = client.post(
            "auth/token", data={"username": name, "password": "PatiYuva2026!"}
        ).json()
        assert result["user"]["role"] == "vet"
        assert (
            client.get(
                "auth/me", headers={"Authorization": "Bearer " + result["access_token"]}
            ).json()
            == result["user"]
        )
    assert (
        client.post(
            "auth/token", data={"username": "PY-1042", "password": "wrong"}
        ).status_code
        == 401
    )
    assert client.delete("users/u-admin", headers=auth("admin")).status_code == 409


def test_adopt(client, auth, sms):
    data = {
        "animal_id": "poyraz",
        "name": "Can",
        "phone": "05551111111",
        "email": "a@example.com",
        "housing": "garden",
        "other_pets": "yes",
        "consent": True,
    }
    row = client.post(
        "adoption-applications",
        json={**data, "sms_code": sms("05324801924")},
        headers=auth("citizen"),
    ).json()
    assert (
        row["id"].startswith("TAL-")
        and row["status"] == "Beklemede"
        and row["target"] == "Poyraz (Golden Kırması)"
    )
    assert (
        client.patch(
            f"requests/{row['id']}/resolve",
            json={"status": "Teslim Alındı", "reply": "test"},
            headers=auth(),
        ).status_code
        == 422
    )
    assert client.patch(
        "animals/poyraz", json={"status": "adopted"}, headers=auth()
    ).is_success
    assert (
        client.post(
            "adoption-applications", json={**data, "sms_code": sms(data["phone"])}
        ).status_code
        == 409
    )
    assert (
        len(
            client.get(
                "me/requests",
                headers={**auth("citizen"), "X-SMS-Code": sms("05324801924")},
            ).json()
        )
        == 5
    )


def test_donate(client, auth, sms):
    row = client.post(
        "supports/mama/contributions",
        json={
            "quantity": 2,
            "anonymous": True,
            "donor_name": "",
            "donor_phone": "1234",
            "sms_code": sms("1234"),
            "donor_email": "a@example.com",
        },
    ).json()
    assert row["amount"] == 1700
    for status, total in [
        ("Teslim Alındı", 38),
        ("Teslim Alındı", 38),
        ("İptal Edildi", 36),
    ]:
        assert client.patch(
            f"requests/{row['id']}/resolve",
            headers=auth(),
            json={"status": status, "reply": "test"},
        ).is_success
        assert client.get("supports/mama").json()["collected_amount"] == total


def test_tracking(client, auth):
    client.headers.update(auth())
    rows = client.get("tracking", params={"phone": "+90 532 480 19 24"}).json()
    assert {r["id"]: r for r in rows} == {
        r["id"]: r for r in DATA["trackingRecords"]["05324801924"]
    }
    assert client.get("tracking?phone=05550000000").json() == []
    for _ in range(18):
        assert client.get("tracking?phone=1").is_success
    assert client.get("tracking?phone=1").status_code == 429


def test_adjust(client, auth):
    for path, field, upper in [
        ("supports/mama", "collected_amount", "target_amount"),
        ("volunteer/shifts/cmt-sabah", "filled", "quota"),
    ]:
        for delta in (999, -999):
            row = client.post(
                path + "/adjust", headers=auth(), json={"delta": delta}
            ).json()
            assert row[field] == (row[upper] if delta > 0 else 0)
    assert (
        client.post(
            "shelters",
            headers=auth(),
            json={"name": "x", "district": "y", "address": "z", "lat": 0, "lng": 30},
        ).status_code
        == 422
    )
    assert len(client.get("shelters/nearest?lat=38&lng=27").json()) == 1


def test_upload(client, auth):
    raw = BytesIO()
    Image.new("RGB", (2, 2)).save(raw, "PNG")
    for content, mime, status in [
        (b"text", "text/plain", 415),
        (b"x" * 5300000, "image/png", 413),
        (raw.getvalue(), "image/png", 201),
    ]:
        result = client.post(
            "uploads", headers=auth(), files={"file": ("test.txt", content, mime)}
        )
        assert result.status_code == status
    assert (
        client.get("http://testserver" + result.json()["url"]).content == raw.getvalue()
    )


def test_seed(db):
    def counts():
        return [
            db.scalar(select(func.count()).select_from(t))
            for t in [Animal, AnimalPhoto, MedicalRecord, StaffRequest, User]
        ]

    before = counts()
    seed(db)
    seed(db)
    assert counts() == before


def test_utils():
    dt = datetime(2026, 12, 4, 22, 5, tzinfo=UTC)
    assert (short_date(dt), long_date(dt), reply_time(dt)) == (
        "05 Ara 2026",
        "5 Aralık 2026",
        "5 Aralık • 01:05",
    )
    assert tr_lower("Iİ") == "ıi" and slugify("Fındık").startswith("findik-")
    for phone in ["0532 480 19 24", "+90 532 480 19 24", "5324801924"]:
        assert normalize_phone(phone) == "05324801924"
