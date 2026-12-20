import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.config import settings
from app.core.security import DB
from app.routers import (
    animals,
    applications,
    auth,
    content,
    medical,
    requests,
    shelters,
    sms,
    stats,
    supports,
    tracking,
    uploads,
    volunteer,
)


def create_app():
    app = FastAPI(title="PatiYuva")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[s.strip() for s in settings.cors_origins.split(",")],
        allow_methods=["*"],
        allow_headers=["Authorization", "Content-Type", "X-SMS-Code"],
        expose_headers=["X-Total-Count", "Content-Disposition"],
        allow_credentials=False,
    )
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    if (
        settings.environment == "production"
        and not settings.upload_dir.resolve().is_relative_to("/data")
    ):
        logging.getLogger(__name__).warning(
            "Mount /data and set UPLOAD_DIR=/data/uploads to persist images."
        )
    app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")

    @app.exception_handler(IntegrityError)
    async def conflict(request: Request, error):
        return JSONResponse(
            {"detail": "Kayıt zaten var veya ilişkili kayıt geçersiz."}, 409
        )

    @app.exception_handler(RequestValidationError)
    async def validation(request: Request, error):
        return JSONResponse(
            {
                "detail": [
                    {k: v for k, v in e.items() if k in ("loc", "msg", "type")}
                    for e in error.errors()
                ]
            },
            422,
        )

    @app.get("/health")
    @app.get("/api/v1/health")
    def health(db: DB):
        try:
            db.scalar(select(1))
        except SQLAlchemyError:
            raise HTTPException(503, "Veritabanına erişilemiyor.")
        return {"status": "ok"}

    for module in (
        auth,
        animals,
        applications,
        content,
        medical,
        requests,
        shelters,
        sms,
        stats,
        supports,
        tracking,
        uploads,
        volunteer,
    ):
        app.include_router(module.router, prefix="/api/v1")
    return app


app = create_app()
