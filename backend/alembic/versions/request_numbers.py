"""Allocate request IDs across all application types."""

from alembic import op
import sqlalchemy as sa

revision = "request_numbers"
down_revision = "b21d0ca23251"
numbers = sa.Sequence("request_number_seq", start=9100)


def upgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute(sa.schema.CreateSequence(numbers))


def downgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute(sa.schema.DropSequence(numbers))
