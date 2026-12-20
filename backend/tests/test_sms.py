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
    bad = f"{(int(code) + 1) % 1000000:06}"
    assert client.post("auth/sms/verify", json={**form, "code": bad}).status_code == 400
    form["code"] = code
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
