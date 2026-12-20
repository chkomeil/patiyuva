import os
from tempfile import TemporaryDirectory
from uuid import uuid4

import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from alembic import command

temp = TemporaryDirectory()
os.environ.update(
    ENVIRONMENT="test",
    DEMO_SMS="true",
    DATABASE_URL=os.getenv("TEST_DATABASE_URL") or "sqlite://",
    SECRET_KEY=uuid4().hex,
    UPLOAD_DIR=temp.name,
    PUBLIC_BASE_URL="",
    SEED_USER_PASSWORD="",
)
from app.core.config import settings
from app.core.security import token_for
from app.db import Base, engine, get_db
from app.main import create_app
from app.models import User
from app.services.limits import attempts
from seed import seed


@pytest.fixture(scope="session", autouse=True)
def database():
    if engine.dialect.name == "postgresql":
        command.upgrade(Config("alembic.ini"), "head")
    else:
        Base.metadata.create_all(engine)
    with Session(engine) as db:
        seed(db, reset=True)


@pytest.fixture
def db(database):
    with engine.connect() as conn:
        transaction = conn.begin()
        if engine.dialect.name == "sqlite":
            conn.exec_driver_sql("BEGIN")
        with Session(
            conn, expire_on_commit=False, join_transaction_mode="rollback_only"
        ) as session:
            yield session
        transaction.rollback()


@pytest.fixture
def client(db, tmp_path, monkeypatch):
    attempts.clear()
    monkeypatch.setattr(settings, "upload_dir", tmp_path)
    app = create_app()
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app, base_url="http://testserver/api/v1/") as c:
        yield c


@pytest.fixture
def auth(db):
    def headers(role="staff"):
        user = db.get(
            User,
            "u-"
            + {
                "staff": "selin",
                "vet": "elif",
                "admin": "admin",
                "citizen": "vatandas",
            }[role],
        )
        return {"Authorization": "Bearer " + token_for(user)}

    return headers


@pytest.fixture
def sms(client):
    def request_code(phone):
        result = client.post("auth/sms/request", json={"phone": phone})
        assert result.is_success, result.text
        return result.json()["demo_code"]

    return request_code
