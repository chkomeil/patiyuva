from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db import get_db
from app.models import User
from app.utils.phone import normalize_phone

DB = Annotated[Session, Depends(get_db)]
passwords = PasswordHash.recommended()
oauth = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token", auto_error=False)
STAFF_ROLES = ("staff", "vet", "admin")


def token_for(user):
    return jwt.encode(
        {
            "sub": user.id,
            "role": user.role,
            "verified_phone": normalize_phone(user.phone)
            if user.role == "citizen"
            else None,
            "exp": datetime.now(UTC)
            + timedelta(minutes=settings.access_token_expire_minutes),
        },
        settings.secret_key,
        algorithm="HS256",
    )


def optional_user(db: DB, token: str | None = Depends(oauth)):
    if token is None:
        return None
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=["HS256"],
            options={"require": ["exp", "sub", "role"]},
        )
        user = db.get(User, payload["sub"])
        if user and user.is_active and user.role == payload["role"]:
            if user.role == "citizen" and (
                not settings.demo_sms
                or not user.phone
                or payload.get("verified_phone") != normalize_phone(user.phone)
            ):
                raise HTTPException(401, "Telefonunuzu yeniden doğrulayın.")
            return user
    except jwt.InvalidTokenError:
        pass
    raise HTTPException(401, "Oturum geçersiz.")


OptionalUser = Annotated[User | None, Depends(optional_user)]


def get_current_user(user: OptionalUser):
    if not user:
        raise HTTPException(401, "Giriş yapmalısınız.")
    return user


Current = Annotated[User, Depends(get_current_user)]


def require_roles(*roles):
    def check(user: Current):
        if user.role not in roles:
            raise HTTPException(403, "Yetkiniz yok.")
        return user

    return Depends(check)


staff = require_roles(*STAFF_ROLES)
vet = require_roles("vet", "admin")
admin = require_roles("admin")
