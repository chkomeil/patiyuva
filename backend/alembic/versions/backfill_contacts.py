"""Restore known citizen email addresses without exposing generated login aliases."""

import sqlalchemy as sa
from alembic import op

revision = "backfill_contacts"
down_revision = "a7bac7361511"


def upgrade():
    users = sa.table(
        "users", *[sa.column(k) for k in ("id", "email", "contact_email", "role")]
    )
    requests = sa.table(
        "requests", *[sa.column(k) for k in ("id", "email", "user_id", "created_at")]
    )
    previous = (
        sa.select(requests.c.email)
        .where(requests.c.user_id == users.c.id, requests.c.email.is_not(None))
        .order_by(requests.c.created_at.desc(), requests.c.id.desc())
        .limit(1)
        .scalar_subquery()
    )
    address = sa.case(
        (users.c.email == users.c.id + sa.literal("@example.com"), previous),
        else_=users.c.email,
    )
    op.execute(
        users.update()
        .where(users.c.role == "citizen", users.c.contact_email.is_(None))
        .values(contact_email=address)
    )


def downgrade():
    # Preserve saved profile data until the column itself is dropped.
    pass
