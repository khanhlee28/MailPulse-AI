# Hệ Thống Bảo Mật Chi Tiết — MailPulse AI Private Beta

Tài liệu kỹ thuật mô tả toàn bộ kiến trúc bảo mật, cơ chế kiểm soát đang vận hành trong mã nguồn MailPulse AI và lộ trình nâng cấp từ **Private Beta (3–5 testers)** lên **Production công khai**.

---

## 1. Tổng Quan Kiến Trúc Phòng Thủ Theo Lớp (Defense-in-Depth)

```text
[Trình duyệt Tester (Vercel HTTPS)]
   │  - PKCE (S256) + browser_nonce trong sessionStorage
   │  - Đọc HTML email qua DOM sanitize + iframe sandbox + CSP
   │  - Header bảo mật: nosniff, X-Frame-Options: DENY, Referrer-Policy
   ▼
[FastAPI Gateway (Render HTTPS)]
   │  - CORS chỉ cho phép origin HTTPS (ENVIRONMENT=production|prod|beta|private-beta)
   │  - Tắt /docs, /redoc, /openapi.json ở môi trường beta/prod
   │  - SecurityHeadersMiddleware + LoggingMiddleware + OAuthCallbackAccessLogFilter
   │  - Lọc IP thật qua TRUSTED_PROXY_IPS (app/api/deps.py:get_client_ip)
   │  - Sliding-window InMemoryRateLimiter trên Auth & OAuth endpoints
   ▼
[Tầng Nghiệp Vụ & Xác Thực]
   │  - Invite-Only Gate: email-bound SHA-256 + single-use DB lock
   │  - JWT Access (60m) + Refresh Rotation (7d, lưu SHA-256 hash trong DB)
   │  - OAuthTransaction (state_hash, browser_nonce_hash, oidc_nonce_hash, code_challenge, TTL 10m)
   │  - Fernet encryption cho OAuth authorization code tạm & Gmail access/refresh tokens
   │  - CRLF Header Injection guard (GmailComposeService.validate_headers)
   │  - AI Prompt Injection guard + Human-in-the-loop Send Confirmation
   ▼
[PostgreSQL Database]
   - Unique indexes bảo vệ quyền sở hữu Google Identity & Connected Account
   - registration_invite_uses (single-use atomic lock)
   - audit_logs (truy vết IP, User-Agent, tài nguyên, hành động)
```

---

## 2. Chi Tiết Từng Lớp Bảo Mật Trong Mã Nguồn

### Lớp 1: Kiểm Soát Truy Cập Private Beta (Invite-Only)
- **Nguồn cấu hình:** Biến môi trường `REGISTRATION_INVITES_JSON` chứa mảng JSON gồm `{ "email", "code_hash", "expires_at" }`.
- **Xác thực (`backend/app/services/registration_invite_service.py`):**
  - Chuẩn hóa email đầu vào (`strip().lower()`).
  - Băm `invite_code` bằng `SHA-256` và so sánh hằng thời gian (`hmac.compare_digest`) cả email lẫn `code_hash`.
  - Kiểm tra `expires_at` bắt buộc có múi giờ (`tzinfo`) và còn hiệu lực tại thời điểm UTC hiện tại.
  - Từ chối các danh sách chứa email hoặc mã trùng lặp ngay khi nạp cấu hình.
- **Chống dùng lại / Race Condition (`backend/app/models/security.py`, `auth_service.py`, `oauth_flow_service.py`):**
  - Bảng `registration_invite_uses` dùng `code_hash` làm khóa chính (`primary_key=True`).
  - Khi đăng ký mật khẩu (`/api/auth/register`) hoặc đăng ký Google lần đầu (`/api/auth/google-login/complete`), tạo user + ghi nhận sử dụng mã mời trong cùng transaction DB; nếu hai request song song dùng cùng mã mời, constraint khóa chính chặn request thứ hai (`HTTP 403`).

### Lớp 2: Xác Thực Người Dùng & Quản Lý Phiên
- **Mật khẩu (`backend/app/core/security.py`):** Băm bằng `bcrypt` với salt ngẫu nhiên (`bcrypt.gensalt()`), tối thiểu 8 ký tự (`RegisterRequest`, `ResetPasswordRequest`).
- **Fail-Fast Secret Validation (`_require_secure_settings`):** Ứng dụng từ chối khởi động nếu `JWT_SECRET_KEY` hoặc `TOKEN_ENCRYPTION_KEY` bị thiếu, còn placeholder hoặc sai định dạng Fernet 32-byte URL-safe base64.
- **JWT & Refresh Token Rotation (`auth_service.py`):**
  - `ACCESS_TOKEN_EXPIRE_MINUTES = 60`, ký `HS256`, chứa `sub`, `type="access"`, `jti`.
  - `REFRESH_TOKEN_EXPIRE_DAYS = 7`, chứa `type="refresh"`, `jti`. Chỉ lưu bản băm `SHA-256` trong bảng `refresh_tokens`.
  - Mỗi lần gọi `/api/auth/refresh`, refresh token cũ bị thu hồi (`revoked=True`) và phát hành cặp token mới.
  - `/api/auth/logout` thu hồi refresh token trong DB và ghi `AuditLog`.
- **Khóa các endpoint nhạy cảm trong môi trường Beta/Prod:**
  - `POST /api/auth/quick-login` trả về `404 Not Found` trừ khi `ENVIRONMENT=development` và `DEMO_LOGIN_ENABLED=True` (`auth_controller.py`).
  - `POST /api/auth/forgot-password` và `/api/auth/reset-password` bị vô hiệu hóa việc tạo/trả token trừ khi `ENVIRONMENT=development` và `PASSWORD_RESET_TEST_MODE=True` (`auth_service.py`).

### Lớp 3: Bảo Mật Google OAuth 2.0 & Chống Chiếm Quyền Tài Khoản
Triển khai trong `backend/app/services/oauth_flow_service.py`, `google_oauth_service.py`, `connected_account_service.py` và `frontend/src/utils/oauth.js`:
1. **Ràng buộc trình duyệt khởi tạo (PKCE + Browser Nonce):**
   - Trước khi chuyển hướng sang Google, trình duyệt sinh `browser_nonce` (32 bytes) và PKCE `code_verifier` (32 bytes), tính `code_challenge = S256(code_verifier)`, lưu tạm trong `sessionStorage`.
   - Backend tạo `OAuthTransaction` với `state_hash`, `browser_nonce_hash`, `oidc_nonce_hash`, `code_challenge`, hiệu lực tối đa **10 phút** (`OAUTH_STATE_LIFETIME`).
2. **Xử lý Callback an toàn (`GET /api/google/callback`):**
   - `OAuthCallbackAccessLogFilter` (`backend/app/main.py`) che query string `?code=...&state=...` thành `?[redacted]` trong `uvicorn.access`.
   - Phản hồi redirect kèm header `Cache-Control: no-store`, `Pragma: no-cache`, `Referrer-Policy: no-referrer`.
   - Authorization code từ Google được mã hóa bằng Fernet (`encrypted_authorization_code`) và chỉ đổi lấy token tại `POST /api/auth/google-login/complete` hoặc `POST /api/google/connect/complete` sau khi xác minh đúng trình duyệt (`browser_nonce` + `code_verifier`) và đúng `user_id` (với luồng connect/reconnect), sử dụng atomic `UPDATE ... WHERE status='callback_received'` + `WITH FOR UPDATE` để chống replay/race condition.
3. **Xác minh ID Token & Scopes:**
   - Kiểm tra chữ ký Google ID Token, `iss` thuộc `accounts.google.com` hoặc `https://accounts.google.com`, `email_verified is True`, và `oidc_nonce_hash` bằng `hmac.compare_digest`.
   - Luồng kết nối Gmail bắt buộc có `gmail.readonly` và `gmail.compose`.
4. **Bảo vệ quyền sở hữu tài khoản (`ConnectedAccount` & `GoogleIdentity`):**
   - Bảng `google_identities` có ràng buộc duy nhất `uq_google_identity_subject`.
   - `backend/app/db/init_db.py:_verify_security_indexes` bắt buộc kiểm tra sự tồn tại của `uq_connected_accounts_provider_subject` và `uq_connected_accounts_user_default` khi khởi động (kết hợp script `migrate_security_package_a.py`).
   - Ngăn chặn tình huống tài khoản Gmail của user A bị gắn sang user B (`HTTP 409 Conflict`).

### Lớp 4: Bảo Vệ Hạ Tầng API, Headers, IP & Rate Limiting
- **CORS nghiêm ngặt (`backend/app/core/config.py`):** Khi `ENVIRONMENT` là `production`, `prod`, `beta` hoặc `private-beta`, `BACKEND_CORS_ORIGINS` loại bỏ toàn bộ `localhost` và báo lỗi khởi động nếu bất kỳ origin nào không phải `https://...` thuần túy.
- **Ẩn tài liệu API công khai (`backend/app/main.py`):** `docs_url`, `redoc_url`, `openapi_url` được đặt `None` ở môi trường beta/prod.
- **HTTP Security Headers (`SecurityHeadersMiddleware` & `frontend/vercel.json`):** Gắn `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Xác định IP tin cậy (`backend/app/api/deps.py:get_client_ip`):** Chỉ đọc `X-Forwarded-For` khi kết nối trực tiếp (`request.client.host`) nằm trong `TRUSTED_PROXY_IPS`. Tất cả controller (`auth`, `connected_account`, `analysis`, `sync`, `draft`, `persona`) và `rate_limiter` đều dùng chung hàm này để tránh giả mạo IP.
- **Rate Limiter (`backend/app/core/rate_limiter.py`):**
  - `/api/auth/login`: 10 req / 60s
  - `/api/auth/register`: 5 req / 60s
  - `/api/auth/refresh`: 30 req / 60s
  - `/api/auth/forgot-password`: 5 req / 60s
  - `/api/google/login-url` & `/api/google/connect`: 10 req / 60s
  - `/api/auth/google-login/complete` & `/api/google/connect/complete`: 10 req / 60s
  - `/api/google/callback`: 20 req / 60s

### Lớp 5: Bảo Mật Nội Dung Email, AI & Gửi Thư
- **Hiển thị HTML Email an toàn (`frontend/src/utils/sanitizeEmailHtml.js`, `ReadingStudio.jsx`):**
  - Lọc bằng `DOMParser`: xóa các thẻ nguy hiểm (`script`, `iframe`, `object`, `embed`, `form`, `input`, `meta`, `base`, `link`, `svg`, `math`), xóa thuộc tính sự kiện `on*` và `srcdoc`, chặn URL `javascript:`/`vbscript:`/`data:text/html`, làm sạch CSS `@import`/`expression()`.
  - Hiển thị trong `<iframe sandbox="allow-same-origin">` kèm `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http: data: cid:; style-src 'unsafe-inline'; font-src https: data:;">` để ngăn chạy script hoàn toàn.
- **Chống CRLF Header Injection (`GmailComposeService.validate_headers`):** Từ chối ký tự `\r` hoặc `\n` trong `Subject`, `To`, `Cc`, `Bcc` (`HTTP 400`).
- **Chống AI Prompt Injection (`backend/app/services/ai_provider.py`):** System prompt quy định nội dung email là dữ liệu không tin cậy; `MockAIProvider` phát hiện mẫu injection phổ biến để cô lập cảnh báo.
- **Human-in-the-Loop:** Hệ thống không tự gửi thư; người dùng xem nháp và bấm xác nhận trước khi gửi qua Gmail API.

---

## 3. Giới Hạn Đã Biết & Lộ Trình Nâng Cấp Sau Beta

| Hạng mục | Trạng thái Beta hiện tại (3–5 người) | Nâng cấp khi mở rộng Public / Production |
|---|---|---|
| **Lưu trữ JWT phía client** | Lưu `localStorage` | Chuyển sang `HttpOnly; Secure; SameSite=Lax` cookies để loại bỏ nguy cơ đánh cắp token nếu có XSS |
| **Rate Limiter** | `InMemoryRateLimiter` theo từng process | Chuyển sang Redis-backed distributed rate limiter (dùng chung nhiều worker/instance) |
| **Database & Backup** | Free PostgreSQL (Render/Supabase), không có PITR cam kết | Nâng cấp gói managed PostgreSQL có automated daily backup + PITR |
| **Google OAuth App Status** | Testing Mode (tối đa 100 Test Users) | Hoàn tất Google OAuth Verification (đặc biệt cho scope `gmail.readonly` / `gmail.compose`, có thể cần CASA assessment) |
| **Quản lý mã mời** | Cấu hình tĩnh qua `REGISTRATION_INVITES_JSON` + bảng `registration_invite_uses` | Chuyển sang admin dashboard / bảng invite động trong DB hoặc mở đăng ký công khai kèm xác minh email |
| **Giám sát & Cảnh báo** | `LoggingMiddleware` + `audit_logs` trong DB | Tích hợp Sentry/Datadog/log drain + cảnh báo tự động khi tăng đột biến `LOGIN_FAILED` hoặc `429` |
