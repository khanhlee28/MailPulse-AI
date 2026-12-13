"""Invalidate issued sessions when account credentials change.

Revision ID: 20261213_token_version
Revises: 8f2fb40bb549
"""
from alembic import op
import sqlalchemy as sa

revision = "20261213_token_version"
down_revision = "8f2fb40bb549"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("token_version", sa.Integer(), server_default="0", nullable=False))
    for name in ("verification_code_hash", "verification_registration_hash"):
        op.add_column("users", sa.Column(name, sa.String(64), nullable=True))
    for name in ("verification_expires_at", "verification_sent_at", "password_reset_sent_at"):
        op.add_column("users", sa.Column(name, sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("verification_attempts", sa.Integer(), server_default="0", nullable=False))


def downgrade() -> None:
    raise RuntimeError("Removing token versions would re-enable revoked sessions; downgrade is disabled.")
