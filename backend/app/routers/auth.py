from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import or_, select, update

from app.core.security import DB, Current, admin, passwords, token_for
from app.enums import UserRole
from app.models import StaffRequest, User
from app.schemas import ContactUpdate, UserCreate, UserRead, UserUpdate
from app.services.common import Paging, assign, get, save
from app.utils.phone import normalize_phone

router = APIRouter()


@router.post("/auth/token")
def login(db: DB, form: Annotated[OAuth2PasswordRequestForm, Depends()]):
    name = form.username.strip()
    user = db.scalar(
        select(User).where(or_(User.email == name.lower(), User.staff_no == name))
    )
    if (
        not user
        or user.role == "citizen"
        or not user.is_active
        or not passwords.verify(form.password, user.password_hash)
    ):
        raise HTTPException(401, "E-posta/sicil no veya şifre hatalı.")
    return {
        "access_token": token_for(user),
        "token_type": "bearer",
        "user": UserRead.model_validate(user),
    }


def write(db, row, values):
    if "email" in values:
        values["email"] = values["email"].lower()
    if "password" in values:
        values["password_hash"] = passwords.hash(values.pop("password"))
    if "email" in values and values.get("role", row.role) == "citizen":
        row.contact_email = values["email"]
    return save(db, assign(row, values))


@router.get("/auth/me", response_model=UserRead)
def me(user: Current):
    return user


@router.patch("/auth/me/contact")
def update_contact(db: DB, user: Current, data: ContactUpdate):
    if user.role != "citizen":
        raise HTTPException(403, "Bu işlem yalnızca vatandaşlar içindir.")
    phone = normalize_phone(data.phone)
    name = data.full_name.strip()
    if not name or not phone or not phone.isascii():
        raise HTTPException(422, "Ad soyad ve telefon numarası gerekli.")
    previous = normalize_phone(user.phone)
    if phone != previous:
        citizens = db.scalars(
            select(User)
            .where(User.role == "citizen", User.phone.is_not(None))
            .order_by(User.id)
            .with_for_update()
        )
        if any(u.id != user.id and normalize_phone(u.phone) == phone for u in citizens):
            raise HTTPException(409, "Bu numara başka bir hesaba kayıtlı.")
        # Bind older phone-only applications before changing the login number.
        db.execute(
            update(StaffRequest)
            .where(
                StaffRequest.phone_normalized == previous,
                StaffRequest.user_id.is_(None),
            )
            .values(user_id=user.id)
        )
    user.phone = data.phone.strip()
    user.full_name = user.title = name
    user.contact_email = data.email
    db.commit()
    return {"access_token": token_for(user), "user": UserRead.model_validate(user)}


@router.get("/users", dependencies=[admin], response_model=list[UserRead])
def users(db: DB, page: Paging, role: UserRole | None = None):
    q = select(User).order_by(User.created_at, User.id)
    return page.rows(db, q.where(User.role == role) if role else q)


@router.post("/users", dependencies=[admin], response_model=UserRead, status_code=201)
def create_user(db: DB, data: UserCreate):
    return write(db, User(id="u-" + uuid4().hex[:12]), data.model_dump())


@router.patch("/users/{id}", dependencies=[admin], response_model=UserRead)
def edit_user(db: DB, id: str, data: UserUpdate):
    return write(db, get(db, User, id), data.model_dump(exclude_unset=True))


@router.delete("/users/{id}", status_code=204)
def delete_user(db: DB, id: str, user: User = admin):
    if id == user.id:
        raise HTTPException(409, "Kendi hesabınızı silemezsiniz.")
    db.delete(get(db, User, id))
    db.commit()
