import re
from io import BytesIO
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from PIL import Image
from pydantic import NonNegativeInt, TypeAdapter, ValidationError
from starlette.concurrency import run_in_threadpool

from app.core.config import settings
from app.core.security import DB, staff
from app.models import Animal, AnimalPhoto
from app.schemas import AnimalPhotoCreate, AnimalPhotoRead, AnimalPhotoUpdate
from app.services.common import assign, get, save

router = APIRouter(dependencies=[staff])
formats = {
    "JPEG": ("image/jpeg", ".jpg"),
    "PNG": ("image/png", ".png"),
    "WEBP": ("image/webp", ".webp"),
}


def store(file):
    limit = settings.max_upload_mb * 1024**2
    raw = file.file.read(limit + 1)
    if len(raw) > limit:
        raise HTTPException(413, "Dosya çok büyük.")
    try:
        with Image.open(BytesIO(raw), formats=list(formats)) as image:
            mime, ext = formats[image.format]
            if file.content_type != mime:
                raise ValueError
            image.verify()
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        raise HTTPException(415, "Desteklenmeyen görsel biçimi.")
    name = uuid4().hex + ext
    (settings.upload_dir / name).write_bytes(raw)
    return settings.public_base_url.rstrip("/") + "/uploads/" + name


@router.post("/uploads", status_code=201)
def upload(file: UploadFile):
    return {"url": store(file)}


def reorder(items, photo, pos):
    if photo in items:
        items.remove(photo)
    items.insert(pos if pos is not None else len(items), photo)
    for i, item in enumerate(items):
        item.position = i


def add_photo(db, id, values, pos, file):
    animal = get(db, Animal, id, lock=True)
    if file:
        values["url"] = store(file)
    photo = AnimalPhoto(**values)
    reorder(animal.photos, photo, pos)
    return save(db, photo)


@router.post("/animals/{id}/photos", response_model=AnimalPhotoRead, status_code=201)
async def add(db: DB, id: str, request: Request):
    try:
        if request.headers.get("content-type", "").startswith("multipart/form-data"):
            async with request.form() as form:
                values = dict(form)
                file = values.pop("file", None)
                if not hasattr(file, "file"):
                    raise HTTPException(422, "Dosya gerekli.")
                pos = TypeAdapter(NonNegativeInt | None).validate_python(
                    values.pop("position", None)
                )
                values = AnimalPhotoCreate.model_validate(
                    {**values, "url": ""}
                ).model_dump()
                return await run_in_threadpool(add_photo, db, id, values, pos, file)
        values = AnimalPhotoCreate.model_validate_json(
            await request.body()
        ).model_dump()
    except ValidationError as exc:
        raise RequestValidationError(exc.errors())
    return await run_in_threadpool(add_photo, db, id, values, None, None)


def lookup(db, id, photo_id):
    animal = get(db, Animal, id, lock=True)
    for photo in animal.photos:
        if photo.id == photo_id:
            return animal, photo
    raise HTTPException(404, "Fotoğraf bulunamadı.")


@router.patch("/animals/{id}/photos/{photo_id}", response_model=AnimalPhotoRead)
def edit(db: DB, id: str, photo_id: int, data: AnimalPhotoUpdate):
    animal, photo = lookup(db, id, photo_id)
    values = data.model_dump(exclude_unset=True)
    if "position" in values:
        reorder(animal.photos, photo, values.pop("position"))
    return save(db, assign(photo, values))


@router.delete("/animals/{id}/photos/{photo_id}", status_code=204)
def delete(db: DB, id: str, photo_id: int):
    animal, photo = lookup(db, id, photo_id)
    name = photo.url.removeprefix(settings.public_base_url.rstrip("/")).removeprefix(
        "/uploads/"
    )
    animal.photos.remove(photo)
    db.commit()
    if re.fullmatch(r"[a-f0-9]{32}\.(jpg|webp|png)", name) and "/uploads/" in photo.url:
        (settings.upload_dir / name).unlink(missing_ok=True)
