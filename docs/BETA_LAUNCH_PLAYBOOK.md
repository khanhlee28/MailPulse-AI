# Hướng Dẫn Triển Khai & Vận Hành Bản Beta Xài Thử (3–5 Testers)

Tài liệu này giúp anh đưa **MailPulse AI Private Beta** lên chạy cho 3–5 người test thật một cách an toàn và có thể kiểm tra ngay.

---

## Bước 1: Sinh Secret & Bảng Mã Mời Cho 3–5 Tester

Chạy từ thư mục `backend/`:

```bash
python scripts/manage_beta_invites.py \
  --emails tester1@gmail.com tester2@gmail.com tester3@gmail.com tester4@gmail.com tester5@gmail.com \
  --days 14 \
  --frontend-url https://<your-vercel-beta-domain> \
  --with-secrets
```

Lệnh này tự động tạo:
1. `REGISTRATION_INVITES_JSON` (chỉ chứa `email`, `code_hash` SHA-256 và `expires_at`, **không lưu mã gốc trên server**).
2. `JWT_SECRET_KEY` và `TOKEN_ENCRYPTION_KEY` mới tinh.
3. **Bảng mã mời riêng** để anh gửi từng mã qua tin nhắn riêng cho từng tester.

Đồng thời đặt `BETA_ALLOWED_EMAILS` thành đúng cùng danh sách tester (email thường hóa, phân cách dấu phẩy). Beta chỉ chấp nhận từ 3 đến 5 email duy nhất. Nếu bật invite, mọi email trong invite cũng phải có trong allowlist; cấu hình không khớp sẽ làm backend từ chối khởi động.

> [!IMPORTANT]
> **Không commit** output chứa mã mời hoặc secret vào Git. Khi cần thêm/đổi tester, chạy lại script với danh sách email mới và cập nhật `REGISTRATION_INVITES_JSON` trên Render.

---

## Bước 2: Cấu Hình Google Cloud Console (Bắt Buộc Cho 3–5 Người Test)

Vì ứng dụng Google OAuth đang ở chế độ **Testing** (chưa verify công khai):
1. Vào **Google Cloud Console → APIs & Services → OAuth consent screen**:
   - **Publishing status:** `Testing`
   - **Test users:** Thêm **đúng 3–5 địa chỉ Gmail** của nhóm test (nếu thiếu, Google sẽ chặn lỗi `Error 403: access_denied` trước khi quay về app).
   - **Privacy Policy link:** Trỏ về `https://<your-vercel-beta-domain>/privacy`.
   - **Scopes:** `openid`, `email`, `profile`, `https://www.googleapis.com/auth/gmail.readonly`, `https://www.googleapis.com/auth/gmail.compose`.
2. Vào **Credentials → OAuth 2.0 Client IDs**:
   - **Authorized JavaScript origins:** `https://<your-vercel-beta-domain>`
   - **Authorized redirect URIs:** `https://<your-render-api-domain>/api/google/callback`

---

## Bước 3: Triển Khai Backend (Render) & Migration Bảo Mật

1. Tạo **Beta Web Service và Beta PostgreSQL riêng**. Không gắn service Beta vào database dev hoặc production, kể cả khi dùng chung tài khoản nhà cung cấp. Tạo database/project riêng trên Neon, Supabase hoặc Render PostgreSQL; dùng database name/user/credentials riêng và chỉ lưu URL trong secret settings của service Beta.
2. Khai báo `BETA_DATABASE_PROVIDER`, `BETA_DATABASE_REGION`, `BACKEND_REGION` và `BETA_OPERATOR_NAME` đúng với cấu hình thực tế. Các giá trị này được hiển thị trong consent notice. Không dùng vùng ghi trong ví dụ nếu hạ tầng thực tế đặt ở nơi khác.
3. Tạo Web Service riêng (Root Directory: `backend`, Start Command: `bash start.sh`); không tái sử dụng `mailpulse-db` production từ `render.yaml`.
4. Điền đầy đủ biến môi trường theo mẫu `backend/.env.beta.example`:
   - `ENVIRONMENT=beta`
   - `DATABASE_URL` (URL của PostgreSQL Beta riêng)
   - `JWT_SECRET_KEY`, `TOKEN_ENCRYPTION_KEY`
   - `BETA_ALLOWED_EMAILS` (3–5 tester); nếu dùng invite, `REGISTRATION_INVITES_JSON` phải có email nằm trong allowlist
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
   - `FRONTEND_URL`, `EXTRA_CORS_ORIGINS` (bắt buộc `https://...`, không có `/` cuối)
   - `AI_PROVIDER=ollama`, `OLLAMA_BASE_URL` trỏ tới Ollama thực tế mà backend Beta truy cập được, cùng model/timeout phù hợp. Private Beta từ chối `mock` và provider chưa được hỗ trợ; lỗi Ollama không tự chuyển sang Mock.
   - `BETA_OPERATOR_NAME`, `BETA_SUBPROCESSORS`, `BACKEND_REGION`, `BETA_DATABASE_PROVIDER`, `BETA_DATABASE_REGION`, `BETA_RETENTION_DAYS` (14–30 ngày). Không deploy khi còn placeholder.
   - `DEMO_LOGIN_ENABLED=False`, `PASSWORD_RESET_TEST_MODE=False`
5. Đặt `RUN_DATABASE_INIT=true` (mặc định trong `start.sh`). `init_database()` dùng SQLAlchemy `create_all(checkfirst=True)` để tạo các bảng mới một cách idempotent, gồm `beta_consents` và `beta_feedback`, trước khi chạy API. Không trỏ vào database khác để “thử migration”.
6. Nếu kết nối vào database đã có dữ liệu trước đó, chạy trước khi deploy:
   ```bash
   python migrate_security_package_a.py
   python migrate_security_package_a.py --apply
   ```

---

## Bước 4: Triển Khai Frontend (Vercel)

1. Tạo project Vercel với **Root Directory:** `frontend`.
2. Thiết lập biến môi trường:
   - `VITE_API_BASE_URL=https://<your-render-api-domain>/api`
3. Deploy — `frontend/vercel.json` đã cấu hình sẵn SPA rewrite và các HTTP security header (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## Bước 5: Checklist Nghiệm Thu Trước Khi Gửi Link Cho Tester

- [ ] Truy cập `https://<your-render-api-domain>/health` trả về `{"status":"healthy"}`.
- [ ] Truy cập `https://<your-render-api-domain>/docs` trả về `404` (đã ẩn Swagger ở môi trường `beta`).
- [ ] Truy cập `https://<your-vercel-beta-domain>/privacy` hiển thị đầy đủ Chính sách bảo mật Beta.
- [ ] Thử đăng ký với email không có mã mời hoặc sai mã mời → bị chặn `403`.
- [ ] Tester 1 đăng ký thành công bằng mã mời (email/password hoặc Google Sign-In) → dùng lại mã đó lần 2 bị chặn `403`.
- [ ] Tester 1 kết nối Gmail phụ thành công tại `/settings/accounts`, đồng bộ được email, xem thử email HTML, tạo nháp và xác nhận gửi thử.
- [ ] Tài khoản không trong `BETA_ALLOWED_EMAILS` bị từ chối `403`; invite không nằm trong allowlist không được sử dụng.
- [ ] Chưa đồng ý `beta-v1.0` thì OAuth connect, Gmail sync và API AI bị chặn `403`; modal hiển thị đủ năm phần disclosure.
- [ ] Remote images trong email không tải trước thao tác “Hiển thị hình ảnh”.
- [ ] Badge `PRIVATE BETA` và AI provider/endpoint khớp cấu hình runtime.
- [ ] Gửi feedback và thao tác xóa dữ liệu tester đã được kiểm thử trên database Beta riêng; kiểm tra nhật ký số lần Google revoke thất bại.
- [ ] Lập lịch vận hành để xóa dữ liệu còn lại không muộn hơn `BETA_RETENTION_DAYS` sau khi kết thúc pilot; nút xóa trong app cho phép tester xóa ngay.
- [ ] Nhắc 3–5 tester chỉ dùng **Gmail phụ / hộp thư thử nghiệm**, không dùng hộp thư chứa dữ liệu nhạy cảm.
