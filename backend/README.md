# PatiYuva API

Use Python 3.12 and PostgreSQL 15+. From backend, install requirements.txt, copy .env.example to .env and set database credentials and a random SECRET_KEY. Run `alembic upgrade head`, then `python seed.py` and `uvicorn app.main:app --reload`. Run `pytest` with SQLite or set TEST_DATABASE_URL to a dedicated disposable PostgreSQL database.

On Railway set the service root to backend, ENVIRONMENT=production, DATABASE_URL, SECRET_KEY, CORS_ORIGINS and PUBLIC_BASE_URL. Mount a persistent volume at /data and set UPLOAD_DIR=/data/uploads. Without a volume uploads disappear on redeployment. Migrations run on startup. Demo data is optional and requires a manual python seed.py with SEED_USER_PASSWORD. Rotate demo credentials before public use.

## Presentation login

Set DEMO_SMS=true only for demonstrations with fictional data. The browser displays the six-digit code instead of sending any message. Anyone who knows a number can view its demo records. Leave this disabled for real data. Any nonblank code is accepted for a pending demo challenge. Challenges expire after five minutes and are single-use. Signed-in users skip challenges. Administrators can delete requests from their details dialog and cannot submit applications. Citizen sessions use the same JWT lifetime as staff sessions (eight hours by default). Staff still use email or personnel number and password. Run alembic upgrade head before starting the server.
Presentation SMS verification is enabled by default in every environment, including production. Any nonblank code is accepted for an active challenge. No SMS provider is contacted.
