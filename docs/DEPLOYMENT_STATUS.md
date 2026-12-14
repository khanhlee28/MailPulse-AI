# Trạng thái triển khai MailPulse AI

**Cập nhật 14/12/2026:** Bản online đầu tiên dùng **Tiếp tục với Google**
(`PUBLIC_REGISTRATION_ENABLED=true`, `PASSWORD_AUTH_ENABLED=false`). Brevo và
đăng ký bằng mật khẩu được hoãn. Gmail và AI trên Cloud vẫn tắt. Hướng dẫn
Brevo bên dưới áp dụng khi mở lại đăng ký bằng mật khẩu. Kiểm tra mã nguồn:
85 kiểm thử xác thực đạt, frontend build thành công. Chưa kiểm tra OAuth thật
trên địa chỉ triển khai.

Cập nhật ngày 13/12/2026 (Asia/Saigon). Đây là trạng thái đã kiểm chứng,
không phải chứng nhận bảo mật hoặc kết luận tuân thủ pháp luật.

## Đã kiểm chứng

- Phạm vi: đồ án sinh viên phi thương mại; dùng địa chỉ web miễn phí của Vercel.
- Vercel Hobby: tùy chọn `Improve models with my data` đã lưu Off.
- Neon: đã tạo dự án riêng `mailpulse-ai-demo`, ID `flat-fog-81257659`,
  gói Free, AWS Singapore. Không sửa dự án `my-first-project` có sẵn.
- Nhánh dữ liệu `production`: `br-morning-mud-bi5tapv6`, PostgreSQL 18.
- Kết nối PostgreSQL từ máy kiểm tra sử dụng TLS, xác nhận tại phía máy khách
  bằng libpq `ssl_in_use`. Không dùng trạng thái TLS giữa proxy và server
  PostgreSQL để suy luận trạng thái TLS của máy khách.
- Migration online đến `20261213_token_version`: đủ 21 bảng ứng dụng và
  `alembic_version`; `alembic check` không phát hiện sai khác cấu trúc.
- Tạo bản ghi kiểm tra, đóng pool, mở kết nối mới và đọc lại thành công;
  bảng kiểm tra sau đó đã được dọn. Đây là kiểm tra reconnect, chưa phải bằng
  chứng khôi phục từ bản sao lưu hoặc restart toàn bộ hạ tầng.
- Đã sửa việc SQLAlchemy mới mặc định chọn psycopg 3: URL PostgreSQL được
  chuẩn hóa về psycopg2 đã khai báo trong requirements, và giữ pool giới hạn.
- Toàn bộ 158 kiểm thử backend đạt trước chỉnh sửa driver; sau chỉnh sửa,
  23 kiểm thử cấu hình/migration đạt, gồm ba trường hợp URL driver mới.
- Frontend production build đạt với HTTPS API URL dành riêng cho kiểm tra build.
  URL này không phải địa chỉ server thực tế và không được dùng để triển khai.
- Quét mẫu khóa bí mật trong các tệp dự kiến đưa lên Git: không có kết quả.
- Brevo: sender `lekhanh051127@gmail.com` có trạng thái Verified; dashboard
  hiển thị hạn mức 300 thư. Chưa có khóa API gửi thư.

## Đang bị chặn

Brevo yêu cầu xác minh điện thoại trước khi tạo API key. Đã sửa số về định dạng
+84 không có số 0 đầu và yêu cầu SMS một lần, rồi thử cuộc gọi. Chủ dự án báo
chưa nhận được mã. Dashboard chưa xác nhận điện thoại, chưa tạo được API key,
chưa gửi email xác minh/khôi phục thật. Giữ bước này trên dashboard để tiếp tục;
không tắt xác minh email trong ứng dụng để vượt qua việc chưa có provider.

## Cần hoàn tất trước khi công bố URL

1. Xác minh điện thoại Brevo bằng số do chủ dự án kiểm soát, hoặc xử lý với
   hỗ trợ Brevo. Tạo key Restricted, chỉ nhóm Transactional email. Quyền All
   của nhóm này cũng cho phép quản lý mẫu và nhật ký; không phải key chỉ gửi.
2. Đưa khóa mail, URL database và các khóa production vào cấu hình riêng của
   Render, không đưa vào chat/Git. Chưa cấu hình các giá trị này trên Render.
3. Thiết lập backend Render Free và frontend Vercel Hobby với URL thật;
   cấu hình CORS, OAuth callback, operator/contact và subprocessors chính xác.
4. Thử backup và restore độc lập. Migration/reconnect không thay thế kiểm tra này.
5. Thử đăng ký, nhận thư thật, mã sai, gửi lại mã, xác minh, đăng nhập, khôi phục
   mật khẩu và thu hồi phiên trên URL HTTPS thật. Kiểm tra headers/CORS/chính sách.

Hiện chưa có website MailPulse được triển khai online. Gmail và AI trên Cloud
tiếp tục tắt theo phạm vi đã chọn.
