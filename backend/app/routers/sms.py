"""Simulated messages for presentations. Never contacts an SMS provider."""

import re
import secrets
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import Field
from sqlalchemy import delete, select

from app.core.config import settings
from app.core.security import DB, passwords, token_for
from app.models import SmsChallenge, User
from app.routers.tracking import limit_ip
from app.schemas import Input, Phone, UserRead
from app.utils.phone import normalize_phone

router = APIRouter(prefix="/auth/sms")


class SendCode(Input):
    phone: Phone


class VerifyCode(SendCode):
    code: str = Field(pattern=r"^[0-9]{6}$")


def check(request, phone):
    if not settings.demo_sms:
        raise HTTPException(403, "Sunum modu kapalı.")
    limit_ip("sms:" + (request.client.host if request.client else "unknown"))
    number = normalize_phone(phone)
    if not re.fullmatch(r"05[0-9]{9}", number):
        raise HTTPException(422, "Geçerli bir cep telefonu numarası girin.")
    return number


@router.post("/request")
def send(db: DB, data: SendCode, request: Request, response: Response):
    number = check(request, data.phone)
    now = datetime.now(UTC)
    db.execute(delete(SmsChallenge).where(SmsChallenge.expires_at <= now))
    code = f"{secrets.randbelow(1000000):06}"
    db.merge(
        SmsChallenge(
            phone=number,
            digest=passwords.hash(code),
            attempts=0,
            expires_at=now + timedelta(minutes=5),
        )
    )
    db.commit()
    response.headers["Cache-Control"] = "no-store"
    return {"demo_code": code, "expires_in": 300}


@router.post("/verify")
def verify(db: DB, data: VerifyCode, request: Request, response: Response):
    number = check(request, data.phone)
    challenge = db.scalar(
        select(SmsChallenge)
        .where(
            SmsChallenge.phone == number, SmsChallenge.expires_at > datetime.now(UTC)
        )
        .with_for_update()
    )
    if not challenge or challenge.attempts >= 5:
        raise HTTPException(400, "Lütfen yeni bir kod alın.")
    if not passwords.verify(data.code, challenge.digest):
        challenge.attempts += 1
        db.commit()
        raise HTTPException(400, "Doğrulama kodu hatalı.")
    db.delete(challenge)
    citizens = db.scalars(
        select(User).where(User.role == "citizen", User.phone.is_not(None))
    )
    user = next((u for u in citizens if normalize_phone(u.phone) == number), None)
    if not user:
        key = "u-" + uuid4().hex[:12]
        user = User(
            id=key,
            phone=number,
            full_name="Vatandaş",
            title="Vatandaş",
            role="citizen",
            email=key + "@example.com",
            password_hash=passwords.hash(secrets.token_urlsafe(32)),
        )
        db.add(user)
    elif not user.is_active:
        raise HTTPException(403, "Hesap pasif.")
    db.commit()
    response.headers["Cache-Control"] = "no-store"
    return {
        "access_token": token_for(user),
        "token_type": "bearer",
        "user": UserRead.model_validate(user),
    }
