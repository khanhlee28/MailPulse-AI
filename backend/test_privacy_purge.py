"""Kiểm tra: ngắt kết nối kèm purge=true xóa sạch dữ liệu của tài khoản, giữ nguyên người dùng."""
import os
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-unit-tests-only-0123456789")
from cryptography.fernet import Fernet
os.environ.setdefault("TOKEN_ENCRYPTION_KEY", Fernet.generate_key().decode())

from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker

from app.db.base import Base
import app.models  # noqa: F401  (đăng ký toàn bộ model)
from app.models import (
    User, ConnectedAccount, EmailThread, EmailMessage, EmailAnalysis,
    ExtractedAction, Deadline, EmailDraft, AuditLog,
)
from app.services.connected_account_service import ConnectedAccountService


def _seed(db):
    user = User(email="u@example.com", hashed_password="x")
    db.add(user); db.flush()
    acc = ConnectedAccount(user_id=user.id, email_address="a@example.com",
                           encrypted_access_token="t", encrypted_refresh_token=None)
    db.add(acc); db.flush()
    th = EmailThread(connected_account_id=acc.id, gmail_thread_id="t1", subject="s")
    db.add(th); db.flush()
    msg = EmailMessage(connected_account_id=acc.id, thread_id=th.id, gmail_message_id="m1",
                       sender="b@example.com", subject="s", body_plain="nội dung thư")
    db.add(msg); db.flush()
    an = EmailAnalysis(email_message_id=msg.id, primary_category="work", summary="tóm tắt")
    db.add(an); db.flush()
    act = ExtractedAction(email_message_id=msg.id, analysis_id=an.id, title="việc")
    db.add(act); db.flush()
    db.add(Deadline(email_message_id=msg.id, action_id=act.id, raw_deadline_text="thứ Năm"))
    db.add(EmailDraft(connected_account_id=acc.id, body_plain="nháp"))
    db.commit()
    return user.id, acc.id


def _count(db, model):
    return db.scalar(select(func.count()).select_from(model))


def test_purge_removes_all_account_data_but_keeps_user():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    db = sessionmaker(bind=engine)()
    user_id, acc_id = _seed(db)

    svc = ConnectedAccountService(db)
    svc.google_oauth.revoke_token = lambda token: True
    result = svc.disconnect_account(user_id=user_id, account_id=acc_id, purge=True)

    assert result["purged"] is True
    for model in (ConnectedAccount, EmailThread, EmailMessage, EmailAnalysis,
                  ExtractedAction, Deadline, EmailDraft):
        assert _count(db, model) == 0, model.__name__
    assert _count(db, User) == 1
    log = db.scalars(select(AuditLog)).one()
    assert log.action == "GOOGLE_ACCOUNT_PURGED"
    assert "a@example.com" not in (log.details or "")


def test_plain_disconnect_keeps_data():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    db = sessionmaker(bind=engine)()
    user_id, acc_id = _seed(db)

    svc = ConnectedAccountService(db)
    svc.google_oauth.revoke_token = lambda token: True
    result = svc.disconnect_account(user_id=user_id, account_id=acc_id)

    assert result["purged"] is False
    assert _count(db, EmailMessage) == 1
