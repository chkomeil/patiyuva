from io import BytesIO

from PIL import Image
from sqlalchemy import select

from app.models import AnimalPhoto


def test_photo_lifecycle(client, db, auth):
    raw = BytesIO()
    Image.new("RGB", (3, 3)).save(raw, "PNG")
    headers = auth()
    path = "animals/poyraz/photos"
    result = client.post(
        path,
        headers=headers,
        files={"file": ("name.png", raw.getvalue(), "image/png")},
        data={"alt": "Orman", "position": "0"},
    )
    assert result.status_code == 201, result.text
    url = result.json()["url"]
    assert client.get("animals/poyraz").json()["photos"][0] == result.json()
    key = db.scalar(select(AnimalPhoto.id).where(AnimalPhoto.url == url))
    resource = f"{path}/{key}"
    assert (
        client.patch(
            resource, headers=headers, json={"alt": "Yeni", "position": 1}
        ).json()["alt"]
        == "Yeni"
    )
    assert client.delete(resource, headers=headers).status_code == 204
    assert client.get("http://testserver" + url).status_code == 404
    assert (
        client.post(
            path, headers=headers, json={"url": "/assets/x.jpg", "alt": "Test"}
        ).status_code
        == 201
    )


def test_volunteer_visit(client, auth, sms):
    form = {"full_name": "Deniz", "phone": "5551010101", "email": "test@example.com"}
    volunteer = dict(
        **form,
        role_id="yuruyus",
        shift_id="cmt-sabah",
        experience="experienced",
        consent=False,
    )
    volunteer["sms_code"] = sms(form["phone"])
    assert client.post("volunteer/applications", json=volunteer).status_code == 422
    volunteer["consent"] = True
    result = client.post("volunteer/applications", json=volunteer)
    assert result.status_code == 201 and result.json()["id"].startswith("GNL-")
    visit = client.post(
        "visit-requests", json={**form, "note": "Gizli", "sms_code": sms(form["phone"])}
    ).json()
    assert visit["target"] == "Barınak Ziyareti"
    client.headers.update(auth())
    response = client.get("tracking?phone=05551010101")
    assert "Gizli" not in response.text and form["phone"] not in response.text
    assert [r["category"] for r in response.json()] == ["visit", "volunteer"]
    assert response.json()[0]["response"] is None
    assert client.patch(
        f"requests/{visit['id']}/resolve",
        headers=auth(),
        json={"status": "Randevu Verildi", "reply": "Tamam"},
    ).is_success
    assert (
        client.get("tracking?phone=05551010101&category=visit").json()[0]["response"][
            "message"
        ]
        == "Tamam"
    )


def test_support_panel(client, auth):
    headers = auth()
    assert client.get("supports?status=all").status_code == 403
    result = client.post(
        "supports",
        headers=headers,
        json={
            "title": "Kış",
            "support_type": "supplies",
            "target_amount": 5,
            "unit": "Adet",
            "urgency": "medium",
            "status": "draft",
            "is_featured": True,
        },
    )
    assert result.status_code == 201, result.text
    c = result.json()
    assert c["code"] == "KD-04" and c["deadline"] == ""
    path = "supports/" + c["id"]
    assert client.get(path).status_code == 403
    assert client.get("supports/featured").json()["id"] == "mama"
    assert (
        client.patch(
            path, headers=headers, json={"collected_amount": 10, "status": "published"}
        ).json()["collected_amount"]
        == 5
    )
    assert client.get("supports/featured").json()["id"] == c["id"]
    assert (
        client.patch(path, headers=headers, json={"package_notes": ["x"]}).status_code
        == 422
    )
    assert client.delete(path, headers=headers).status_code == 204


def test_site_shelter(client, auth):
    headers = auth()
    assert client.get("stats/dashboard", headers=headers).json()["active_animals"] == 7
    assert client.get("stats/public").json()["waiting_count"] == 7
    assert (
        client.get("shelters/export", headers=headers)
        .headers["Content-Disposition"]
        .endswith("barinaklar.json")
    )
    assert client.delete("shelters/bornova", headers=headers).status_code == 204
    assert client.get("animals/poyraz").json()["shelter_id"] == ""
    settings = client.get("site/settings").json()
    settings["visit_note"] = "  Yeni  "
    assert (
        client.put("site/settings", headers=headers, json=settings).json()["visit_note"]
        == "Yeni"
    )
    story = client.get("site/weekly-story").json()
    assert client.put(
        "site/weekly-story", headers=headers, json={"title": "Test"}
    ).json() == {**story, "title": "Test"}


def test_admin_user_creation(client, auth):
    data = {
        "full_name": "Test",
        "email": "HELLO@example.com",
        "password": "TestExample-123",
    }
    response = client.post(
        "users", headers=auth("admin"), json={**data, "role": "staff", "title": "Test"}
    )
    assert response.status_code == 201
    user = response.json()
    assert (
        user["role"] == "staff"
        and user["email"] == "hello@example.com"
        and "password" not in response.text
    )
    assert (
        client.post("auth/register", json={**data, "role": "admin"}).status_code == 404
    )
    headers = auth("admin")
    assert client.patch(
        "users/" + user["id"], headers=headers, json={"is_active": False}
    ).is_success
    assert (
        client.post(
            "auth/token", data={"username": data["email"], "password": data["password"]}
        ).status_code
        == 401
    )
    assert client.delete("users/" + user["id"], headers=headers).status_code == 204


def test_health_cors(client):
    result = client.get("health", headers={"Origin": "http://localhost:5173"})
    assert result.json() == {"status": "ok"}
    assert "X-Total-Count" in result.headers["access-control-expose-headers"]


def test_staff_form_details(client, auth, sms):
    data = {
        "animal_id": "poyraz",
        "name": "Test",
        "phone": "123",
        "email": "test@example.com",
        "housing": "garden",
        "other_pets": "yes",
        "reason": "Bahçeli ev",
        "consent": True,
    }
    key = client.post(
        "adoption-applications", json={**data, "sms_code": sms(data["phone"])}
    ).json()["id"]
    path = "requests/" + key
    assert client.get(path).status_code == 401
    assert client.get(path, headers=auth("citizen")).status_code == 403
    details = client.get(path, headers=auth("admin")).json()
    assert details["email"] == data["email"]
    assert details["details"] == {
        k: data[k] for k in ("housing", "other_pets", "reason", "consent")
    }
    assert details["reply_author"] is None
    assert details["replied_at"] is None
    volunteer = client.get("requests/GNL-4812", headers=auth()).json()
    assert volunteer["role_id"] == "yuruyus"
    assert volunteer["shift_id"] == "cmt-sabah"


def test_admin_deletion_and_session_profile(client, auth):
    admin = auth("admin")
    data = {"phone": "000000", "full_name": "Changed", "email": "other@example.com"}
    assert client.post("visit-requests", json=data, headers=admin).status_code == 403
    row = client.post("visit-requests", json=data, headers=auth("citizen"))
    assert row.status_code == 201
    path = "requests/" + row.json()["id"]
    details = client.get(path, headers=admin).json()
    assert details["applicant"] == "Örnek Vatandaş"
    assert details["phone"] == "0532 480 19 24"
    assert details["email"] == "vatandas@ornek.com"
    for role in ("staff", "vet", "citizen"):
        assert client.delete(path, headers=auth(role)).status_code == 403
    assert client.delete(path, headers=admin).status_code == 204
    assert client.get(path, headers=admin).status_code == 404
    before = client.get("supports/asi").json()["collected_amount"]
    assert client.delete("requests/KTK-3291", headers=admin).status_code == 204
    assert client.get("supports/asi").json()["collected_amount"] == before - 2
    assert client.delete("requests/KTK-3291", headers=admin).status_code == 404
