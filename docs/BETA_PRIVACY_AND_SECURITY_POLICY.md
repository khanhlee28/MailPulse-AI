# Chính Sách Bảo Mật & Quyền Riêng Tư — MailPulse AI Private Beta

**Phạm vi áp dụng:** Môi trường thử nghiệm kín (Private Beta) dành cho 3–5 người dùng được mời trực tiếp.
**Trang công khai trong ứng dụng:** `/privacy` (hoặc `/security`).

---

## 1. Mục đích & Giới hạn của Phiên Bản Beta

- MailPulse AI Beta là môi trường thử nghiệm tính năng quản lý hộp thư Gmail hợp nhất, phân loại email, trích xuất việc cần làm/deadline và gợi ý nháp phản hồi.
- Chỉ từ **3–5 email** trong `BETA_ALLOWED_EMAILS` được đăng nhập. Nếu bật `REGISTRATION_INVITES_JSON`, mã mời phải gắn với email trong allowlist và chỉ được dùng một lần.
- Phiên bản Beta miễn phí sử dụng hạ tầng thử nghiệm ngắn hạn; dữ liệu có thể bị đặt lại khi cập nhật schema hoặc kết thúc giai đoạn thử nghiệm.
- Môi trường, PostgreSQL, credentials và log Beta phải tách biệt dev/production. Consent phiên bản `beta-v1.0` được ghi nhận trước khi kết nối Gmail và sử dụng AI.

## 2. Dữ Liệu Được Thu Thập & Mục Đích Xử Lý

| Nhóm dữ liệu | Chi tiết cụ thể | Mục đích sử dụng |
|---|---|---|
| **Tài khoản người dùng** | Email, họ tên hiển thị, mật khẩu đã băm (`bcrypt`) | Xác thực đăng nhập và quản lý hồ sơ |
| **Tài khoản Google/Gmail liên kết** | Google `sub` ID, địa chỉ Gmail, tên hiển thị, `scopes`, OAuth access/refresh token (mã hóa Fernet) | Đồng bộ thư và hỗ trợ soạn/gửi thư qua Gmail API |
| **Dữ liệu Email đồng bộ** | Message ID, Thread ID, tiêu đề, người gửi/nhận, snippet, `body_plain`, `body_html`, nhãn, metadata tệp đính kèm | Hiển thị hộp thư hợp nhất, tìm kiếm và phân tích |
| **Kết quả AI & Nháp thư** | Tóm tắt, phân loại ưu tiên, hành động cần làm, deadline, persona, bản nháp thư | Hỗ trợ người dùng xử lý công việc nhanh hơn |
| **Nhật ký bảo mật (`audit_logs`)** | Hành động (`REGISTER`, `LOGIN_SUCCESS`, `LOGIN_FAILED`, `REFRESH_TOKEN`, `LOGOUT`, `GOOGLE_ACCOUNT_*`, thao tác nháp/gửi), địa chỉ IP (đã lọc qua `TRUSTED_PROXY_IPS`), User-Agent, timestamp | Phát hiện bất thường, điều tra sự cố và kiểm soát truy cập |
| **Beta consent (`beta_consents`)** | `user_id`, `policy_version`, `accepted_at`, IP tùy chọn | Lưu bằng chứng đồng ý trước khi kết nối Gmail/dùng AI |

## 3. Quyền Truy Cập Google OAuth & Nguyên Tắc Kiểm Soát

- **Đăng nhập bằng Google:** Chỉ yêu cầu quyền nhận dạng cơ bản (`openid`, `email`, `profile`).
- **Kết nối Gmail:** Chỉ yêu cầu quyền tối thiểu cần thiết:
  - `https://www.googleapis.com/auth/gmail.readonly` (đọc và đồng bộ hộp thư)
  - `https://www.googleapis.com/auth/gmail.compose` (tạo nháp và gửi thư theo yêu cầu)
- Hệ thống **không** yêu cầu phạm vi toàn quyền `mail.google.com` và **không** tự động gửi email thay người dùng. Mọi email gửi đi đều phải qua bước kiểm tra và xác nhận thủ công từ người dùng.

## 4. Xử Lý AI & Cam Kết Không Chia Sẻ Dữ Liệu

- Private Beta hiện yêu cầu `AI_PROVIDER=ollama`; endpoint `OLLAMA_BASE_URL` đang cấu hình được hiển thị trong consent notice cho tester đã đăng nhập.
- Nội dung prompt được gửi tới endpoint Ollama do đơn vị vận hành cấu hình. Nếu Ollama không khả dụng, Beta báo lỗi thay vì tự động chuyển sang Mock.
- Nội dung email luôn được xử lý như dữ liệu không tin cậy (untrusted input) trong cả prompt AI lẫn trình đọc HTML (đã lọc thẻ/thuộc tính nguy hiểm và chạy trong iframe sandbox + CSP).
- Ảnh từ máy chủ bên ngoài trong email bị chặn mặc định; tester phải bấm “Hiển thị hình ảnh”. Khi bật, máy chủ ảnh có thể biết IP và thời điểm truy cập.
- MailPulse AI **không** bán, **không** chia sẻ thương mại và **không** dùng nội dung hộp thư của tester để huấn luyện mô hình công khai.

## 5. Bảo Vệ Dữ Liệu & Các Rủi Ro Đã Biết Trong Bản Beta

1. **Mã hóa tại nghỉ & truyền tải:**
   - Mật khẩu băm bằng `bcrypt`; refresh token và mã mời được băm `SHA-256` trước khi lưu DB.
   - OAuth access/refresh token và authorization code tạm thời được mã hóa đối xứng bằng `Fernet`.
   - Giao tiếp giữa người dùng, Frontend và Backend sử dụng HTTPS; CORS chỉ cho phép origin HTTPS đã khai báo.
2. **Các giới hạn minh bạch của giai đoạn Beta:**
   - JWT access/refresh token hiện lưu ở `localStorage` trên trình duyệt; tester nên tránh extension không tin cậy và chỉ dùng hộp thư phụ.
   - Cơ sở dữ liệu miễn phí của bản thử nghiệm không có cam kết sao lưu định kỳ / Point-in-Time Recovery (PITR).
   - **Khuyến cáo bắt buộc cho 3–5 tester:** Chỉ kết nối Gmail phụ hoặc hộp thư thử nghiệm; tuyệt đối không dùng hộp thư chứa OTP ngân hàng, tài liệu mật hoặc dữ liệu không thể mất.

## 6. Quyền Của Người Thử Nghiệm (Tester Rights)

- **Ngắt kết nối ngay lập tức:** Trong mục *Cài đặt tài khoản* (`/settings/accounts`), tester có thể xóa liên kết Gmail bất kỳ lúc nào; hệ thống gọi API thu hồi token của Google (`oauth2.googleapis.com/revoke`) và xóa token đã mã hóa trong DB.
- **Thu hồi từ phía Google:** Tester cũng có thể tự thu hồi quyền tại `Google Account → Security → Third-party apps & services`.
- **Yêu cầu xóa tài khoản & dữ liệu:** Tester có thể yêu cầu quản trị viên xóa toàn bộ bản ghi người dùng, email đồng bộ và nhật ký liên quan sau khi kết thúc đợt test.
- **Xóa tức thì:** Nút “Ngắt kết nối Gmail & Xóa toàn bộ dữ liệu thử nghiệm” sẽ revoke Google token, xóa dữ liệu Gmail/AI, hồ sơ, consent, feedback và audit log của user. API báo rõ số lần Google revoke thất bại.
- **Thời hạn lưu:** Dữ liệu được lưu tối đa theo `BETA_RETENTION_DAYS` (14–30 ngày sau khi pilot kết thúc); quản trị viên cần purge dữ liệu còn lại trong thời hạn này.
