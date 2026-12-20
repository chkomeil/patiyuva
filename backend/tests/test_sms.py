from datetime import UTC, datetime, timedelta

import pytest

from app.core.config import settings
from app.models import SmsChallenge


@pytest.mark.parametrize("phone", ["05324801924", "05557893210"])
def test_demo_session(client, phone):
    assert client.get("tracking?phone=" + phone).status_code == 401
    form = {"phone": phone}
    code = client.post("auth/sms/request", json=form).json()["demo_code"]
    assert len(code) == 6
    bad = "  "
    assert client.post("auth/sms/verify", json={**form, "code": bad}).status_code == 400
    form["code"] = "7"
    result = client.post("auth/sms/verify", json=form)
    assert result.status_code == 200, result.text
    assert client.post("auth/sms/verify", json=form).status_code == 400
    client.headers["Authorization"] = "Bearer " + result.json()["access_token"]
    assert client.get("auth/me").json()["role"] == "citizen"
    assert client.get("requests").status_code == 403
    assert client.get("tracking?phone=05551111222").status_code == 403
    assert len(client.get("me/requests").json()) == (4 if phone == "05324801924" else 0)


def test_expiry(client, db, monkeypatch):
    form = {"phone": "05324801924"}
    code = client.post("auth/sms/request", json=form).json()["demo_code"]
    db.get(SmsChallenge, form["phone"]).expires_at = datetime.now(UTC) - timedelta(
        seconds=1
    )
    db.commit()
    assert (
        client.post("auth/sms/verify", json={**form, "code": code}).status_code == 400
    )
    monkeypatch.setattr(settings, "demo_sms", False)
    assert client.post("auth/sms/request", json=form).status_code == 403
    assert (
        client.post(
            "auth/token",
            data={"username": "vatandas@ornek.com", "password": "PatiYuva2026!"},
        ).status_code
        == 401
    )


def test_profile_follows_phone(client):
    def login(number):
        client.headers.pop("Authorization", None)
        data = {"phone": number}
        code = client.post("auth/sms/request", json=data).json()["demo_code"]
        result = client.post("auth/sms/verify", json={**data, "code": code}).json()
        client.headers["Authorization"] = "Bearer " + result["access_token"]
        return result["user"]

    assert login("1234")["full_name"] == ""
    assert (
        client.post(
            "adoption-applications",
            json={
                "name": "  Deniz Test  ",
                "phone": "9999",
                "email": "deniz@example.com",
                "animal_id": "poyraz",
                "housing": "garden",
                "other_pets": "no",
                "consent": True,
            },
        ).status_code
        == 201
    )
    assert client.get("auth/me").json()["full_name"] == "Deniz Test"
    assert client.get("auth/me").json()["contact_email"] == "deniz@example.com"
    assert login("9999")["full_name"] == ""
    assert client.get("me/requests").json() == []
    assert login("12 34")["full_name"] == "Deniz Test"
    assert len(client.get("me/requests").json()) == 1
    assert (
        client.post(
            "supports/mama/contributions",
            json={
                "anonymous": True,
                "donor_name": "Deniz Test",
                "donor_email": "deniz@example.com",
                "quantity": 1,
            },
        ).status_code
        == 201
    )
    assert client.get("auth/me").json()["full_name"] == "Deniz Test"
    assert client.get("auth/me").json()["contact_email"] == "deniz@example.com"
    records = client.get("me/requests").json()
    assert len(records) == 2
    assert (
        next(r for r in records if r["category"] == "donation")["campaign_id"] == "mama"
    )
    assert (
        next(r for r in records if r["category"] == "adoption")["animal_id"] == "poyraz"
    )


def test_form_requires_fresh_code(client, sms, db):
    from sqlalchemy import func, select

    from app.models import StaffRequest

    def count():
        return db.scalar(select(func.count()).select_from(StaffRequest))

    form = {"phone": "13579", "full_name": "Test"}
    before = count()
    assert client.post("visit-requests", json=form).status_code == 400
    sms(form["phone"])
    form["sms_code"] = ""
    assert client.post("visit-requests", json=form).status_code == 400
    assert count() == before
    form["sms_code"] = "test"
    assert client.post("visit-requests", json=form).status_code == 201
    assert client.post("visit-requests", json=form).status_code == 400
    assert count() == before + 1


def test_contact_edit_preserves_history_and_session(client, auth):
    previous = auth("citizen")
    data = {"phone": "12345678", "full_name": "Yeni İsim", "email": "new@example.com"}
    assert (
        client.patch("auth/me/contact", headers=auth("admin"), json=data).status_code
        == 403
    )
    assert client.patch("auth/me/contact", json=data).status_code == 401
    response = client.patch("auth/me/contact", headers=previous, json=data)
    assert response.status_code == 200
    current = {"Authorization": "Bearer " + response.json()["access_token"]}
    assert client.get("auth/me", headers=previous).status_code == 401
    profile = client.get("auth/me", headers=current).json()
    assert profile["full_name"] == data["full_name"]
    assert profile["contact_email"] == data["email"]
    assert profile["phone"] == data["phone"]
    assert len(client.get("me/requests", headers=current).json()) == 4
    old = {"phone": "05324801924"}
    client.post("auth/sms/request", json=old)
    result = client.post("auth/sms/verify", json={**old, "code": "1"}).json()
    assert result["records"] == []
    assert (
        client.patch(
            "auth/me/contact", headers=current, json={**data, **old}
        ).status_code
        == 409
    )
    assert client.get("auth/me", headers=current).json() == profile
