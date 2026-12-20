from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import or_, select

from app.core.security import DB, Current, admin, passwords, token_for
from app.enums import UserRole
from app.models import User
from app.schemas import Registration, UserCreate, UserRead, UserUpdate
from app.services.common import Paging, assign, get, save

router = APIRouter()


@router.post("/auth/token")
def login(db: DB, form: Annotated[OAuth2PasswordRequestForm, Depends()]):
    name = form.username.strip()
    user = db.scalar(
        select(User).where(or_(User.email == name.lower(), User.staff_no == name))
    )
    if (
        not user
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
    return save(db, assign(row, values))


@router.post("/auth/register", status_code=201, response_model=UserRead)
def register(db: DB, data: Registration):
    return write(
        db,
        User(id="u-" + uuid4().hex[:12], role="citizen", title=data.full_name),
        data.model_dump(),
    )


@router.get("/auth/me", response_model=UserRead)
def me(user: Current):
    return user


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
