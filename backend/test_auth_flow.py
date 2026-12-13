import time
import uuid
from fastapi.testclient import TestClient
from app.main import app
from app.core.rate_limiter import login_rate_limiter, register_rate_limiter
from app.core.config import settings
from test_support import configure_registration_invite

client = TestClient(app)

def test_full_auth_suite():
    login_rate_limiter.history.clear()
    register_rate_limiter.history.clear()
    print("=== STARTING AUTHENTICATION INTEGRATION TEST SUITE ===")
    
    # 0. Health check
    res = client.get("/health")
    assert res.status_code == 200, f"Health check failed: {res.text}"
    data = res.json()
    assert data["status"] == "healthy"
    print(" [PASS] Health check is healthy and DB is connected")

    # Generate unique test email
    unique_suffix = uuid.uuid4().hex[:8]
    test_email = f"testuser_{unique_suffix}@example.com"
    test_password = "SecurePassword123!"
    new_password = "UpdatedPassword456!"
    invite_code = configure_registration_invite(settings, test_email)
    settings.PASSWORD_RESET_TEST_MODE = True

    # 1. Register thành công
    res = client.post("/api/auth/register", json={
        "email": test_email,
        "password": test_password,
        "confirm_password": test_password,
        "full_name": "Test Suite User",
        "invite_code": invite_code,
    })
    assert res.status_code == 201, f"Register failed: {res.text}"
    reg_data = res.json()
    assert "access_token" in reg_data
    assert "refresh_token" in reg_data
    assert reg_data["user"]["email"] == test_email
    print(" [PASS] 1. Register successfully")

    # 1b. Short password validation (< 8 chars)
    res = client.post("/api/auth/register", json={
        "email": f"short_{unique_suffix}@example.com",
        "password": "short",
        "confirm_password": "short"
    })
    assert res.status_code == 422, f"Short password should fail with 422: {res.text}"
    print(" [PASS] 1b. Password < 8 characters rejected (422)")

    # 1c. Password confirmation mismatch
    res = client.post("/api/auth/register", json={
        "email": f"mismatch_{unique_suffix}@example.com",
        "password": "ValidPassword123!",
        "confirm_password": "DifferentPassword123!"
    })
    assert res.status_code == 422, f"Password confirmation mismatch should fail with 422: {res.text}"
    print(" [PASS] 1c. Mismatched confirmation password rejected (422)")

    # 2. Register email trùng
    res = client.post("/api/auth/register", json={
        "email": test_email,
        "password": "AnotherPassword123!",
        "confirm_password": "AnotherPassword123!",
        "full_name": "Duplicate User",
        "invite_code": invite_code
    })
    assert res.status_code == 403, f"Used invite should fail with 403: {res.text}"
    assert "invitation code" in res.json()["detail"].lower()
    print(" [PASS] 2. Reused invitation rejected")

    # 3. Login đúng
    res = client.post("/api/auth/login", json={
        "email": test_email,
        "password": test_password
    })
    assert res.status_code == 200, f"Login failed: {res.text}"
    login_data = res.json()
    access_token = login_data["access_token"]
    refresh_token = login_data["refresh_token"]
    assert access_token
    assert refresh_token
    print(" [PASS] 3. Login with correct credentials succeeded")

    # 4. Login sai mật khẩu
    res = client.post("/api/auth/login", json={
        "email": test_email,
        "password": "WrongPassword999!"
    })
    assert res.status_code == 401, f"Wrong password should return 401: {res.text}"
    assert res.json()["detail"] == "Invalid email or password"
    print(" [PASS] 4. Login with wrong password rejected without revealing account status")

    # 5. Login email không tồn tại
    res = client.post("/api/auth/login", json={
        "email": f"nonexistent_{unique_suffix}@example.com",
        "password": test_password
    })
    assert res.status_code == 401, f"Nonexistent email should return 401: {res.text}"
    # Exact same error message to avoid user enumeration
    assert res.json()["detail"] == "Invalid email or password"
    print(" [PASS] 5. Login with non-existent email rejected with identical error message")

    # 5b. Account is_active = false cannot login
    from app.db.session import SessionLocal
    from app.models.user import User
    db = SessionLocal()
    u = db.query(User).filter(User.email == test_email).first()
    u.is_active = False
    db.commit()
    db.close()

    res = client.post("/api/auth/login", json={
        "email": test_email,
        "password": test_password
    })
    assert res.status_code == 403, f"Inactive user should return 403: {res.text}"
    print(" [PASS] 5b. Inactive user account login rejected (403)")

    # Re-enable user for remaining tests
    db = SessionLocal()
    u = db.query(User).filter(User.email == test_email).first()
    u.is_active = True
    db.commit()
    db.close()

    # 6. Access protected API không token
    res = client.get("/api/users/me")
    assert res.status_code == 401, f"Protected endpoint without token should return 401: {res.text}"
    print(" [PASS] 6. Access protected API without token rejected (401)")

    # 7. Access protected API với token hợp lệ
    headers = {"Authorization": f"Bearer {access_token}"}
    res = client.get("/api/users/me", headers=headers)
    assert res.status_code == 200, f"Protected endpoint with token failed: {res.text}"
    user_me = res.json()
    assert user_me["email"] == test_email
    assert user_me["full_name"] == "Test Suite User"
    print(" [PASS] 7. Access protected API with valid token returned profile")

    # 8. Refresh token
    res = client.post("/api/auth/refresh", json={
        "refresh_token": refresh_token
    })
    assert res.status_code == 200, f"Token refresh failed: {res.text}"
    refreshed_data = res.json()
    new_access_token = refreshed_data["access_token"]
    new_refresh_token = refreshed_data["refresh_token"]
    assert new_access_token
    assert new_refresh_token
    print(" [PASS] 8. Refresh token rotated and returned new token pair")

    # 9. Profile update
    res = client.put("/api/users/me", headers={"Authorization": f"Bearer {new_access_token}"}, json={
        "full_name": "Updated User Name",
        "avatar_url": "https://example.com/avatar.png"
    })
    assert res.status_code == 200, f"Profile update failed: {res.text}"
    assert res.json()["full_name"] == "Updated User Name"
    assert res.json()["avatar_url"] == "https://example.com/avatar.png"
    print(" [PASS] 9. Profile update succeeded")

    # 10. Change password
    res = client.post("/api/auth/change-password", headers={"Authorization": f"Bearer {new_access_token}"}, json={
        "current_password": test_password,
        "new_password": new_password,
        "confirm_password": new_password
    })
    assert res.status_code == 200, f"Change password failed: {res.text}"
    print(" [PASS] 10. Change password succeeded")

    # Verify login with new password
    res = client.post("/api/auth/login", json={
        "email": test_email,
        "password": new_password
    })
    assert res.status_code == 200, f"Login with new password failed: {res.text}"
    active_tokens = res.json()
    active_refresh = active_tokens["refresh_token"]
    active_access = active_tokens["access_token"]
    print(" [PASS] 10b. Login with new password verified")

    # 11. Logout
    res = client.post("/api/auth/logout", headers={"Authorization": f"Bearer {active_access}"}, json={
        "refresh_token": active_refresh
    })
    assert res.status_code == 200, f"Logout failed: {res.text}"
    print(" [PASS] 11. Logout succeeded")

    # 12. Refresh token sau logout phải bị từ chối
    res = client.post("/api/auth/refresh", json={
        "refresh_token": active_refresh
    })
    assert res.status_code == 401, f"Revoked refresh token should be rejected with 401: {res.text}"
    print(" [PASS] 12. Refresh token after logout was properly rejected (401)")

    # 13. Forgot Password and Reset Password flow
    res = client.post("/api/auth/forgot-password", json={
        "email": test_email
    })
    assert res.status_code == 200, f"Forgot password failed: {res.text}"
    forgot_data = res.json()
    assert "reset_token" in forgot_data, "Reset token should be provided in development mode"
    reset_tok = forgot_data["reset_token"]
    print(" [PASS] 13a. Forgot password requested and token issued")

    # Reset with invalid token
    res = client.post("/api/auth/reset-password", json={
        "token": "invalid-token-" + "x" * 32,
        "new_password": "ResetPassword789!"
    })
    assert res.status_code == 400
    print(" [PASS] 13b. Reset password with invalid token rejected (400)")

    # Reset with valid token
    res = client.post("/api/auth/reset-password", json={
        "token": reset_tok,
        "new_password": "ResetPassword789!",
        "confirm_password": "ResetPassword789!"
    })
    assert res.status_code == 200, f"Reset password failed: {res.text}"
    print(" [PASS] 13c. Reset password with valid token succeeded")

    # Login with reset password
    res = client.post("/api/auth/login", json={
        "email": test_email,
        "password": "ResetPassword789!"
    })
    assert res.status_code == 200
    print(" [PASS] 13d. Login with reset password verified")

    print("\n ALL BACKEND AUTHENTICATION INTEGRATION TESTS PASSED SUCCESSFULLY! ")

if __name__ == "__main__":
    test_full_auth_suite()
