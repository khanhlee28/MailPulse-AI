# HỒ SƠ BÀN GIAO KỸ THUẬT & HƯỚNG DẪN DEMO ĐỒ ÁN — MAILPULSE AI

**Phiên bản tài liệu:** 1.0 (Nhánh `feature/private-beta`)

**Phạm vi:** Tài liệu tổng hợp kiến trúc kỹ thuật, ma trận tính năng & bảo mật đã kiểm chứng, hướng dẫn chạy Local Demo khi bảo vệ đồ án, cấu hình triển khai Private Beta / Production và kịch bản trình diễn 5 phút trước Hội đồng.

---

## 1. Kiến trúc tổng thể & Tech Stack thực tế

### 1.1. Sơ đồ kiến trúc 3 tầng & Luồng dữ liệu

```text
+-------------------------------------------------------------------------+
| 1. FRONTEND (React 18 + Vite SPA + CSS Variables Light/Dark)            |
|  - Auth & OAuth Proof: PKCE (S256) + browser_nonce (sessionStorage)     |
|  - Safe Email Viewer: DOMPurify + DOMParser + <iframe sandbox> + CSP    |
|  - Remote Images: Mặc định chặn, chỉ tải khi bấm "Hiển thị hình ảnh"    |
|  - Voice-to-Mail: Web Speech API (SpeechRecognition) -> điền bản nháp   |
|  - Privacy & Consent: 7 trang chính sách công khai + 2 lớp Consent UI   |
+------------------------------------+------------------------------------+
                                     | HTTPS / REST JSON (Bearer JWT)
                                     v
+-------------------------------------------------------------------------+
| 2. BACKEND API GATEWAY & SERVICES (Python + FastAPI + SQLAlchemy)       |
|  - Security Headers: nosniff, DENY, Referrer-Policy,                    |
|    Permissions-Policy: camera=(), microphone=(self), geolocation=()     |
|  - Access Control: Invite Gate (SHA-256, 1 lần) + Beta Allowlist (<=5)  |
|  - Guards: require_beta_consent (403) + require_ai_processing (403)     |
|  - OAuth Hardening: OAuthTransaction (TTL 10m), Fernet encryption,      |
|    ID Token nonce check, OAuthCallbackAccessLogFilter                   |
|  - Rate Limiter: InMemory sliding-window + TRUSTED_PROXY_IPS            |
|  - Human-in-the-Loop: confirm_send=True + atomic 'sending' lock       |
+-------------------+-------------------------+---------------------------+
                    |                         |
                    v                         v
+-------------------------------+   +-------------------------------------+
| 3A. DATABASE (SQLAlchemy)     |   | 3B. EXTERNAL & AI SERVICES          |
|  - Production/Beta: PostgreSQL|   |  - Google OAuth 2.0 & Gmail API     |
|    (Neon / Supabase / Render) |   |    (openid, email, profile,         |
|  - Local Dev/Test: SQLite     |   |     gmail.readonly, gmail.compose)  |
|    hoặc SQL Server (pyodbc)   |   |  - AI Engine: Ollama (qwen2.5:3b)   |
|  - 21 bảng + 2 unique indexes |   |    hoặc MockAIProvider (chỉ dev)    |
+-------------------------------+   +-------------------------------------+
```

### 1.2. Bảng Tech Stack chi tiết trong mã nguồn

| Thành phần | Công nghệ & Thư viện thực tế | Vai trò trong hệ thống |
|---|---|---|
| **Frontend** | React 18.2, React Router DOM 6, Vite 5, Axios, `lucide-react`, `dompurify` 3.5 | Giao diện hộp thư hợp nhất, Reading Studio, trình soạn thảo, 7 trang pháp lý & điều khiển đồng ý |
| **Voice-to-Mail** | Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) qua `useVoiceDictation.js` | Thu âm trực tiếp trên trình duyệt (`vi-VN`, `en-US`) chuyển thành văn bản bản nháp |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic v2, `httpx` | REST API (`/api` và `/api/v1`), xác thực, đồng bộ Gmail, điều phối AI & audit |
| **Database & ORM** | SQLAlchemy 2.0, `psycopg2-binary` (PostgreSQL), `sqlite3`, `pyodbc` (SQL Server local) | Lưu 21 bảng nghiệp vụ, trạng thái đồng bộ, consent, lịch sử AI Opt-in và `audit_logs` |
| **Bảo mật & Mã hóa** | `pyjwt` (HS256), `bcrypt`, `cryptography.fernet`, `hashlib` (SHA-256), `hmac` | Hash mật khẩu, xoay vòng Refresh Token, mã hóa OAuth token & auth code |
| **Google Integration** | `google-auth`, `google-auth-oauthlib`, Gmail REST API v1 | Đăng nhập Google & đồng bộ/soạn/gửi Gmail với quyền tối thiểu |
| **AI Provider** | Ollama (`/api/chat`, mặc định `qwen2.5:3b`) & `MockAIProvider` (offline heuristic) | Tóm tắt, phân loại, trích xuất việc cần làm/deadline, Smart Reply & AI Compose |

---

## 2. Ma trận Tính năng & Cơ chế Bảo mật đã kiểm chứng

### 2.1. Ma trận Tính năng Cốt lõi

| Nhóm tính năng | Endpoints / Thành phần chính | Hành vi thực tế đã kiểm chứng |
|---|---|---|
| **Xác thực & Mời Beta** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `POST /api/google/login-url`, `POST /api/auth/google-login/complete` | Yêu cầu mã mời gắn email + hết hạn + dùng 1 lần (`registration_invite_uses`); `BETA_ALLOWED_EMAILS` giới hạn 3–5 email khi `ENVIRONMENT=beta`; chặn `quick-login` (`404`) và reset token ngoài `development`. |
| **Quản lý Hộp thư hợp nhất** | `GET /api/emails`, `GET /api/emails/{id}`, `GET /api/threads/{id}`, `POST /api/connected-accounts/{id}/sync/initial`, `/sync` | Đồng bộ đa tài khoản Gmail, lọc theo trạng thái/nhãn/tìm kiếm, cô lập dữ liệu tuyệt đối theo `user_id`. |
| **AI Triage & Trích xuất Deadline** | `POST /api/emails/{id}/analyze`, `POST /api/emails/analyze-batch`, `GET /api/actions`, `GET /api/deadlines`, `GET /api/dashboard/summary` | Tóm tắt tiếng Việt, phân loại (`DEADLINE`, `TASK`, `MEETING`, `APPROVAL`, `NEED_REPLY`, `NOTIFICATION`, v.v.), tính điểm ưu tiên (`PriorityService`), trích xuất & parse hạn chót (`DeadlineParserService`). |
| **AI Smart Reply & Persona** | `POST /api/emails/{id}/smart-reply`, `POST /api/emails/ai-compose`, `GET/POST/PUT/DELETE /api/personas` | Tạo gợi ý phản hồi hoặc soạn mới theo Persona (`professional`, `formal`, `friendly`, `concise`, `assertive`), cảnh báo từ khóa tài chính/mật khẩu và cách ly Prompt Injection. |
| **Voice-to-Mail** | `frontend/src/hooks/useVoiceDictation.js`, `frontend/src/components/EmailComposer.jsx` | Chuyển giọng nói thành văn bản chèn vào `body_plain` (chỉ là bản nháp), tự dừng micro khi hủy/gửi/unmount, báo lỗi rõ nếu trình duyệt không hỗ trợ hoặc từ chối Micro; tùy chọn AI trau chuốt câu chữ chỉ chạy khi đã bật AI Opt-in. |
| **Soạn & Gửi thư an toàn** | `POST/PUT/DELETE /api/drafts`, `POST /api/drafts/{id}/save-to-gmail`, `POST /api/drafts/{id}/send` | Hỗ trợ lưu nháp cục bộ, đồng bộ Gmail Drafts, Reply/Reply-All/Forward; bắt buộc `confirm_send=True` + xác nhận trên `SendConfirmModal`. |

### 2.2. Ma trận Bảo mật & Quyền riêng tư (3 lớp)

| Lớp kiểm soát | Cơ chế cụ thể | Điểm kiểm chứng trong mã nguồn & Test |
|---|---|---|
| **Lớp 1 — Minh bạch (Policy)** | 7 trang công khai: `/privacy`, `/terms`, `/ai-policy`, `/subprocessors`, `/data-retention`, `/cookie-policy`, `/security-incident` + `BetaConsentModal` | Dữ liệu hiển thị lấy động từ `GET /api/beta/public-disclosure` (`ai_provider`, `ai_model`, `ai_endpoint`, vùng lưu trữ, thời hạn lưu giữ); nêu rõ `localStorage`/`sessionStorage`, dữ liệu bên thứ ba trong email và ranh giới Voice-to-Mail. *(Lưu ý: Các kiểm soát kỹ thuật không thay thế đánh giá pháp lý độc lập).* |
| **Lớp 2 — Quản trị (Governance)** | Tách bạch OAuth & AI Opt-in + Quyền xóa dữ liệu | - `beta_consents`: Bắt buộc đồng ý `beta-v1.0` trước khi kết nối/đồng bộ Gmail ở môi trường Beta.<br>- `ai_processing_enabled`: Mặc định `False`; mọi thao tác `OPT_IN`/`OPT_OUT` ghi bất biến vào `ai_processing_consent_events` + `audit_logs`.<br>- Chưa bật AI Opt-in → mọi AI API trả `HTTP 403 (AI_OPT_IN_REQUIRED)` và không gọi Ollama; đọc/đồng bộ/gửi thủ công vẫn hoạt động.<br>- `DELETE /api/beta/my-data` (từ Profile & Connected Accounts): revoke Google token và xóa dữ liệu user khỏi DB. |
| **Lớp 3 — Kỹ thuật (Engineering)** | Mã hóa, OAuth PKCE, Chống XSS/Injection, Rate Limit | - **Token & Mật khẩu:** OAuth token & auth code mã hóa đối xứng **Fernet**; mật khẩu băm `bcrypt`; refresh token & mã mời băm **SHA-256**.<br>- **OAuth 2.0:** PKCE (`S256`) + `browser_nonce` + `oidc_nonce` + `state` TTL 10 phút; unique index `uq_google_identity_subject`, `uq_connected_accounts_provider_subject`, `uq_connected_accounts_user_default` ngăn chiếm quyền giữa user.<br>- **Chống XSS & Tracking:** `DOMPurify` + `DOMParser` lọc tag/thuộc tính nguy hiểm, render trong `<iframe sandbox="allow-same-origin">` + CSP; giữ URL ảnh từ xa ở `data-mailpulse-remote-*` tới khi bấm *"Hiển thị hình ảnh"*.<br>- **Header & Network:** Chặn CRLF header injection (`\r`/`\n`), ẩn `/docs` ở `beta`/`production`, CORS chỉ nhận `https://` ở `beta`/`production`, `Permissions-Policy: camera=(), microphone=(self), geolocation=()`, `InMemoryRateLimiter` + `TRUSTED_PROXY_IPS`. |

---

## 3. Hướng dẫn chạy Local Demo & Triển khai Private Beta / Production

### 3.1. Chạy Local Demo khi bảo vệ đồ án (SQLite + Ollama)

> **Lưu ý bảo mật:** Không đưa giá trị thật của `JWT_SECRET_KEY`, `TOKEN_ENCRYPTION_KEY`, `GOOGLE_CLIENT_SECRET` hay `DATABASE_URL` vào tài liệu hoặc Git.

1. **Chuẩn bị AI cục bộ (Ollama):**
   - Cài đặt Ollama và tải model `qwen2.5:3b`:
     ```bash
     ollama pull qwen2.5:3b
     ollama serve
     ```
2. **Cấu hình Backend (`backend/.env`):**
   - Sao chép từ `backend/.env.example`, giữ `ENVIRONMENT=development` để thuận tiện demo local (hoặc cấu hình `ENVIRONMENT=beta` nếu muốn trình diễn đầy đủ invite + consent gate).
   - Dùng SQLite cục bộ nhanh (ví dụ `DATABASE_URL=sqlite:///./local_demo.sqlite`) hoặc PostgreSQL/SQL Server local.
   - Sinh khóa ngẫu nhiên cho `JWT_SECRET_KEY` và `TOKEN_ENCRYPTION_KEY`:
     ```bash
     python -c "import secrets; print(secrets.token_urlsafe(48))"
     python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
     ```
   - Đặt `AI_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://localhost:11434`, `OLLAMA_MODEL=qwen2.5:3b`.
   - Khởi tạo DB & chạy API:
     ```bash
     cd backend
     python -m app.db.init_db
     uvicorn app.main:app --host 127.0.0.1 --port 8000
     ```
   - Kiểm tra `http://127.0.0.1:8000/health` trả về `{"status":"healthy"}`.
3. **Cấu hình & Chạy Frontend (`frontend/`):**
   - Trong `frontend/.env`, đặt `VITE_API_BASE_URL=http://localhost:8000/api` (hoặc `/api/v1`).
   - Chạy dev server:
     ```bash
     cd frontend
     npm install
     npm run dev
     ```
   - Mở trình duyệt Chrome/Edge tại `http://localhost:5173` (Chrome/Edge hỗ trợ tốt Web Speech API cho Voice-to-Mail trên `localhost`).

### 3.2. Cấu hình môi trường Private Beta & Production

| Hạng mục | Private Beta (`ENVIRONMENT=beta`) | Production (`ENVIRONMENT=production`) |
|---|---|---|
| **Database** | PostgreSQL tách biệt hoàn toàn (ví dụ Neon/Supabase tại Singapore), `RUN_DATABASE_INIT=true` ở lần đầu; nếu nâng cấp DB cũ cần chạy `migrate_security_package_a.py` và `--apply`. | Managed PostgreSQL có automated backup & PITR. |
| **Kiểm soát đăng ký** | `BETA_ALLOWED_EMAILS` (3–5 email thật) + `REGISTRATION_INVITES_JSON` sinh bằng `python scripts/manage_beta_invites.py --emails ... --with-secrets`. | Bỏ giới hạn 5 tester; dùng hệ thống mời động hoặc mở đăng ký kèm xác minh email. |
| **Google OAuth** | Chế độ **Testing**, khai báo 3–5 Test Users; Authorized JS Origin là HTTPS frontend; Redirect URI là `https://<api-domain>/api/google/callback`. | Hoàn tất Google OAuth App Verification cho `gmail.readonly` & `gmail.compose`. |
| **AI Provider** | Bắt buộc `AI_PROVIDER=ollama` với `OLLAMA_BASE_URL=https://...` (non-local, fail-closed `HTTP 503` khi mất kết nối). | Server Ollama/LLM riêng có xác thực & TLS; theo dõi `ai_processing_consent_events`. |
| **Bảo mật nâng cao** | `DEMO_LOGIN_ENABLED=False`, `PASSWORD_RESET_TEST_MODE=False`, CORS HTTPS-only, ẩn `/docs`, cấu hình `TRUSTED_PROXY_IPS`. | Khuyến nghị nâng cấp JWT từ `localStorage` sang `HttpOnly; Secure; SameSite=Lax` cookie và chuyển Rate Limiter sang Redis. |

---

## 4. Kịch bản Demo 5 phút trước Hội đồng

1. **Phút 0:00 – 0:45 | Đăng nhập & Trang công khai Minh bạch:**
   - Mở trang chủ `/` và trỏ nhanh qua bộ trang chính sách (`/privacy`, `/ai-policy`, `/cookie-policy`) — nhấn mạnh dữ liệu runtime lấy trực tiếp từ backend.
   - Đăng nhập bằng tài khoản demo/tài khoản đã tạo (hoặc trình diễn cơ chế chặn khi chưa có mã mời).
2. **Phút 0:45 – 1:45 | Consent 2 lớp & Tách bạch quyền AI:**
   - Mở `/settings/accounts` hoặc `/profile`: chỉ ra công tắc **Cho phép AI phân tích nội dung email** mặc định đang **TẮT**.
   - Thử mở một email và cho thấy đồng bộ/đọc thư hoạt động bình thường nhưng phân tích AI được bảo vệ bởi cơ chế Opt-in; sau đó bật AI Opt-in qua hộp thoại xác nhận `AIOptInModal`.
3. **Phút 1:45 – 2:45 | Hộp thư hợp nhất, Đọc an toàn & Trích xuất AI:**
   - Ở `/inbox`, lọc theo danh mục AI; bấm mở một email HTML có ảnh từ xa để minh họa **ảnh bên ngoài bị chặn mặc định** và chỉ tải khi bấm *"Hiển thị hình ảnh"*.
   - Xem kết quả phân tích trên `AnalysisPanel`: tóm tắt tiếng Việt, mức ưu tiên, danh sách Việc cần làm và Deadline; điều hướng nhanh sang `/actions` hoặc `/deadlines`.
4. **Phút 2:45 – 4:15 | Voice-to-Mail & AI Smart Reply theo Persona (Human-in-the-Loop):**
   - Bấm **AI Smart Reply** hoặc mở khung soạn thư (`EmailComposer`): chọn Persona (ví dụ *Trang trọng* hoặc *Ngắn gọn*).
   - Bấm nút **Đọc thành nháp (Voice-to-Mail)** trên Chrome/Edge, nói một câu ngắn bằng tiếng Việt → văn bản điền vào bản nháp (không tự gửi).
   - Bấm **Trau chuốt nháp bằng AI** (hoặc **Viết AI Reply**) để AI hoàn thiện lời văn; bấm **Gửi Email** để hiện `SendConfirmModal` — nhấn mạnh nguyên tắc **Human-in-the-Loop** (người dùng luôn là người duyệt và xác nhận cuối cùng).
5. **Phút 4:15 – 5:00 | Kiểm soát dữ liệu & Kết luận:**
   - Vào `/profile` hoặc `/settings/accounts`, giới thiệu chức năng **Ngắt kết nối Gmail & Xóa toàn bộ dữ liệu** (`DELETE /api/beta/my-data`) và tổng kết khả năng kiểm thử tự động (82 backend tests + production build).
