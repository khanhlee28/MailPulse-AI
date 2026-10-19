import uuid
from unittest.mock import patch
from fastapi.testclient import TestClient

from app.main import app
from app.core.security import decrypt_token
from app.db.session import SessionLocal
from app.models.connected_account import ConnectedAccount
from app.models.security import AuditLog

client = TestClient(app)

def create_test_user():
    suffix = uuid.uuid4().hex[:8]
    email = f"user_{suffix}@example.com"
    pwd = "TestPassword123!"
    res = client.post("/api/auth/register", json={
        "email": email,
        "password": pwd,
        "confirm_password": pwd,
        "full_name": f"User {suffix}"
    })
    assert res.status_code == 201
    data = res.json()
    return data["user"]["id"], email, data["access_token"]

def test_milestone5_suite():
    print("\n=== STARTING MILESTONE 5 GOOGLE OAUTH & CONNECTED ACCOUNTS TEST SUITE ===")

    # 17. /health vẫn pass
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"
    print(" [PASS] 17. Health check is healthy and DB is connected")

    # Setup User A and User B
    user_a_id, user_a_email, token_a = create_test_user()
    user_b_id, user_b_email, token_b = create_test_user()
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # 1. Protected connect endpoint không token -> 401
    res = client.get("/api/google/connect")
    assert res.status_code == 401, f"Connect without token must be 401: {res.text}"
    print(" [PASS] 1. Protected connect endpoint without token rejected (401)")

    # 2. User hợp lệ lấy được authorization URL
    res = client.get("/api/google/connect", headers=headers_a)
    assert res.status_code == 200
    auth_data = res.json()
    assert "authorization_url" in auth_data
    assert "state" in auth_data
    assert "accounts.google.com" in auth_data["authorization_url"]
    assert "client_id" in auth_data["authorization_url"]
    assert "gmail.readonly" in auth_data["authorization_url"]
    state_a1 = auth_data["state"]
    print(" [PASS] 2. Valid user successfully generated Google Authorization URL & CSRF state")

    # 3. OAuth state được tạo và validate
    from app.services.google_oauth_service import GoogleOAuthService
    oauth_service = GoogleOAuthService()
    test_state = oauth_service.generate_state(user_a_id)
    assert oauth_service.validate_state(test_state) == user_a_id
    # Check one-time use
    assert oauth_service.validate_state(test_state) is None, "State must be consumed after single use"
    print(" [PASS] 3. OAuth state generated, validated, and enforced one-time use")

    # 4. Callback state sai -> reject (302 redirect with google_error)
    res = client.get("/api/google/callback?code=mock_code&state=invalid_state_123", follow_redirects=False)
    assert res.status_code == 302
    assert "google_error" in res.headers["location"]
    print(" [PASS] 4. Callback with invalid state properly rejected and redirected with error")

    # Dynamic test gmail addresses
    gmail_suffix = uuid.uuid4().hex[:6]
    test_gmail_1 = f"personal_{gmail_suffix}@gmail.com"
    test_gmail_2 = f"work_{gmail_suffix}@gmail.com"

    # Mock Google Token & UserInfo responses
    mock_token_resp_1 = {
        "access_token": "ya29.mock_google_access_token_1",
        "refresh_token": "1//mock_google_refresh_token_1",
        "expires_in": 3600,
        "scope": "openid email profile https://www.googleapis.com/auth/gmail.readonly",
    }
    mock_userinfo_1 = {
        "id": f"google_sub_{gmail_suffix}_1",
        "email": test_gmail_1,
        "name": "Khanh Personal",
        "picture": "https://lh3.googleusercontent.com/avatar1.jpg"
    }

    # 5. Connect Gmail thành công (User A connects account 1)
    with patch.object(GoogleOAuthService, "exchange_code", return_value=mock_token_resp_1), \
         patch.object(GoogleOAuthService, "get_user_info", return_value=mock_userinfo_1):
        res = client.get(f"/api/google/callback?code=valid_code_1&state={state_a1}", follow_redirects=False)
        assert res.status_code == 302, f"Expected 302 redirect, got {res.status_code}: {res.headers}"
        assert "google=connected" in res.headers["location"], f"Expected google=connected in {res.headers.get('location')}"
    print(" [PASS] 5. Connect Gmail successfully processed and redirected")

    # 6. Connected account token được lưu encrypted trong DB
    db = SessionLocal()
    acc_1_db = db.query(ConnectedAccount).filter(
        ConnectedAccount.user_id == user_a_id,
        ConnectedAccount.email_address == test_gmail_1
    ).first()
    assert acc_1_db is not None
    assert acc_1_db.encrypted_access_token != "ya29.mock_google_access_token_1", "Access token must NOT be plaintext"
    assert acc_1_db.encrypted_refresh_token != "1//mock_google_refresh_token_1", "Refresh token must NOT be plaintext"
    assert decrypt_token(acc_1_db.encrypted_access_token) == "ya29.mock_google_access_token_1"
    assert decrypt_token(acc_1_db.encrypted_refresh_token) == "1//mock_google_refresh_token_1"
    assert acc_1_db.is_default is True, "First connected account must automatically be default"
    acc_1_id = acc_1_db.id
    db.close()
    print(" [PASS] 6. Tokens stored strongly encrypted via Fernet in database")

    # 7. API list accounts không trả token
    res = client.get("/api/connected-accounts", headers=headers_a)
    assert res.status_code == 200
    accounts_a = res.json()
    assert len(accounts_a) == 1
    assert accounts_a[0]["email_address"] == test_gmail_1
    assert accounts_a[0]["is_default"] is True
    assert "encrypted_access_token" not in accounts_a[0]
    assert "encrypted_refresh_token" not in accounts_a[0]
    assert "access_token" not in accounts_a[0]
    assert "refresh_token" not in accounts_a[0]
    print(" [PASS] 7. API list accounts verified: zero OAuth tokens exposed to client")

    # 8. Connect Gmail thứ hai thành công (User A connects account 2)
    res = client.get("/api/google/connect", headers=headers_a)
    state_a2 = res.json()["state"]

    mock_token_resp_2 = {
        "access_token": "ya29.mock_google_access_token_2",
        "refresh_token": "1//mock_google_refresh_token_2",
        "expires_in": 3600,
        "scope": "openid email profile https://www.googleapis.com/auth/gmail.readonly",
    }
    mock_userinfo_2 = {
        "id": f"google_sub_{gmail_suffix}_2",
        "email": test_gmail_2,
        "name": "Khanh Work",
    }

    with patch.object(GoogleOAuthService, "exchange_code", return_value=mock_token_resp_2), \
         patch.object(GoogleOAuthService, "get_user_info", return_value=mock_userinfo_2):
        res = client.get(f"/api/google/callback?code=valid_code_2&state={state_a2}", follow_redirects=False)
        assert res.status_code == 302
        assert "google=connected" in res.headers["location"]

    res = client.get("/api/connected-accounts", headers=headers_a)
    accounts_a = res.json()
    assert len(accounts_a) == 2
    acc_2 = next(a for a in accounts_a if a["email_address"] == test_gmail_2)
    acc_1 = next(a for a in accounts_a if a["email_address"] == test_gmail_1)
    assert acc_1["is_default"] is True
    assert acc_2["is_default"] is False, "Second connected account must NOT be default by default"
    acc_2_id = acc_2["id"]
    print(" [PASS] 8. Connect second Gmail succeeded (Multi-Gmail working)")

    # 9. Cùng user connect lại Gmail cũ không tạo duplicate
    res = client.get("/api/google/connect", headers=headers_a)
    state_a3 = res.json()["state"]

    mock_token_resp_reconnect = {
        "access_token": "ya29.reconnected_access_token_1",
        "expires_in": 7200,
        "scope": "openid email profile",
    }
    with patch.object(GoogleOAuthService, "exchange_code", return_value=mock_token_resp_reconnect), \
         patch.object(GoogleOAuthService, "get_user_info", return_value=mock_userinfo_1):
        res = client.get(f"/api/google/callback?code=valid_code_reconnect&state={state_a3}", follow_redirects=False)
        assert res.status_code == 302

    res = client.get("/api/connected-accounts", headers=headers_a)
    assert len(res.json()) == 2, "Reconnecting same Gmail must update, not duplicate"
    # Check that access token was updated in DB
    db = SessionLocal()
    acc_1_updated = db.query(ConnectedAccount).filter(ConnectedAccount.id == acc_1_id).first()
    assert decrypt_token(acc_1_updated.encrypted_access_token) == "ya29.reconnected_access_token_1"
    # Refresh token preserved since re-login didn't supply a new one
    assert decrypt_token(acc_1_updated.encrypted_refresh_token) == "1//mock_google_refresh_token_1"
    db.close()
    print(" [PASS] 9. Reconnecting existing Gmail successfully updated without duplicates")

    # 10. User A không xem được account của User B & ngược lại
    res = client.get(f"/api/connected-accounts/{acc_1_id}", headers=headers_b)
    assert res.status_code == 404, f"User B accessing User A's account must return 404: {res.text}"
    print(" [PASS] 10. Cross-account access denied: User B cannot view User A's account")

    # 11. User A không disconnect được account User B & ngược lại
    res = client.delete(f"/api/connected-accounts/{acc_1_id}", headers=headers_b)
    assert res.status_code == 404, f"User B disconnecting User A's account must return 404: {res.text}"
    print(" [PASS] 11. Cross-account action denied: User B cannot disconnect User A's account")

    # 12. Set default Gmail thành công
    res = client.patch(f"/api/connected-accounts/{acc_2_id}/default", headers=headers_a)
    assert res.status_code == 200
    assert res.json()["is_default"] is True
    print(" [PASS] 12. Set default Gmail succeeded")

    # 13. Chỉ tồn tại một default account/user
    res = client.get("/api/connected-accounts", headers=headers_a)
    accounts = res.json()
    defaults = [a for a in accounts if a["is_default"]]
    assert len(defaults) == 1
    assert defaults[0]["id"] == acc_2_id
    print(" [PASS] 13. Verified exactly ONE primary/default account per user")

    # 14. Enable/disable sync thành công
    res = client.patch(f"/api/connected-accounts/{acc_2_id}/sync", headers=headers_a, json={"sync_enabled": False})
    assert res.status_code == 200
    assert res.json()["sync_enabled"] is False

    res = client.patch(f"/api/connected-accounts/{acc_2_id}/sync", headers=headers_a, json={"sync_enabled": True})
    assert res.status_code == 200
    assert res.json()["sync_enabled"] is True
    print(" [PASS] 14. Enable / Disable sync toggling succeeded")

    # 15. Disconnect account thành công
    with patch.object(GoogleOAuthService, "revoke_token", return_value=True):
        res = client.delete(f"/api/connected-accounts/{acc_1_id}", headers=headers_a)
        assert res.status_code == 200
    
    # Check status changed to disconnected
    res = client.get(f"/api/connected-accounts/{acc_1_id}", headers=headers_a)
    assert res.status_code == 200
    assert res.json()["connection_status"] == "disconnected"
    assert res.json()["is_active"] is False
    print(" [PASS] 15. Disconnect account and token revocation succeeded")

    # 16. Audit log được ghi đầy đủ
    db = SessionLocal()
    actions = [
        row[0] for row in db.query(AuditLog.action).filter(AuditLog.user_id == user_a_id).all()
    ]
    expected_actions = [
        "GOOGLE_ACCOUNT_CONNECTED",
        "GOOGLE_ACCOUNT_RECONNECTED",
        "GOOGLE_ACCOUNT_SET_DEFAULT",
        "GOOGLE_ACCOUNT_SYNC_ENABLED",
        "GOOGLE_ACCOUNT_SYNC_DISABLED",
        "GOOGLE_ACCOUNT_DISCONNECTED",
    ]
    for exp in expected_actions:
        assert exp in actions, f"Missing audit log action {exp} in recorded logs {actions}"
    
    # Check that NO raw tokens leaked in details
    audit_records = db.query(AuditLog).filter(AuditLog.user_id == user_a_id).all()
    for rec in audit_records:
        if rec.details:
            assert "mock_google_access_token" not in rec.details
            assert "mock_google_refresh_token" not in rec.details
    db.close()
    print(" [PASS] 16. Audit logs thoroughly verified with zero token leakage")

    # 18. Authentication regression tests vẫn pass
    from test_auth_flow import test_full_auth_suite
    test_full_auth_suite()
    print(" [PASS] 18. Milestone 4 Authentication regression suite passed 100%")

    print("\n ALL MILESTONE 5 GOOGLE OAUTH & CONNECTED ACCOUNTS TESTS PASSED SUCCESSFULLY! ")

if __name__ == "__main__":
    test_milestone5_suite()
