# Rà soát chính sách và bảo mật trước khi mở công khai

Ngày: 13/12/2026. Phạm vi: mã nguồn hiện tại trong workspace, gồm các thay đổi chưa commit. Đây là kiểm tra code và thử nghiệm local, chưa phải kiểm thử xâm nhập hoặc kết luận tuân thủ pháp luật.

## Cập nhật sau khắc phục trong cùng ngày

Các mục bên dưới được giữ làm bằng chứng của lần rà soát ban đầu. Sau yêu cầu
cải thiện và mở đăng ký với mã xác minh email, đã thực hiện:

- Thêm đăng ký public email/mật khẩu, mã sáu số, thời hạn 10 phút, tối đa năm
  lần nhập sai, gửi lại sau 60 giây và ràng buộc bằng chứng với lần đăng ký.
  Tài khoản chưa xác minh không được đăng nhập hoặc truy cập API bảo vệ.
- Đổi/reset mật khẩu thu hồi refresh token và tăng token_version để từ chối
  access token cũ; xoay refresh token dùng cập nhật nguyên tử có điều kiện.
- Chặn liên kết Google chỉ dựa vào email. Thêm email recovery qua Resend HTTPS
  API, token một lần 30 phút, không trả raw token trong production.
- Sửa policy về private beta, việc thu hồi Google có thể thất bại, SLA chưa
  kiểm chứng và cách chuyển khóa Fernet. Thêm CSP vào production build và
  giới hạn số khóa trong rate limiter; limiter vẫn chưa phân tán.
- 136 test backend đạt, gồm migration SQLite và các kịch bản bảo mật mới.
  Frontend production build thành công. Đã xác nhận qua trình duyệt local
  chuỗi đăng ký → nhập mã → đăng nhập → vào ứng dụng, với mail giả lập.

Chưa deploy Cloud, chưa gửi mail thật, chưa kiểm chứng PostgreSQL/Neon và
backup/restore thật. Operator/contact, mail sender, DNS và provider secrets cần
cấu hình chính xác trước khi mở dịch vụ. localStorage JWT và retention job
chưa có vẫn là giới hạn được công bố. Xem [PUBLIC_AUTH_SETUP.md](./PUBLIC_AUTH_SETUP.md).

## Kết luận ban đầu trước sửa code

**Kết luận: chưa sẵn sàng mở đăng ký công khai.** Giữ việc triển khai công khai ở trạng thái tạm dừng theo yêu cầu chủ dự án. Chưa sửa luồng đăng ký hoặc thay đổi cấu hình triển khai trong lần rà soát này.

## Các vấn đề cần xử lý

### 1. P1 — Đổi mật khẩu không thu hồi refresh token đã cấp

`backend/app/services/auth_service.py:343` cập nhật mật khẩu nhưng không thu hồi phiên. Trong khi đó `refresh_token` chỉ kiểm tra token còn hiệu lực, chưa bị thu hồi và tài khoản đang hoạt động. Người đang giữ refresh token cũ tiếp tục lấy access token sau khi chủ tài khoản đổi mật khẩu; thời hạn refresh mặc định là bảy ngày.

Đã tái hiện trên SQLite độc lập: đăng nhập, đổi mật khẩu, dùng refresh token trước khi đổi mật khẩu; yêu cầu vẫn thành công. Đây là vấn đề trong luồng hiện tại, không phụ thuộc mở đăng ký công khai.

Khắc phục: thu hồi refresh token cũ cùng giao dịch đổi mật khẩu; xác định cách vô hiệu hóa access token cũ, ví dụ phiên/version trên tài khoản. Thêm kiểm tra hồi quy cho cả hai loại token.

### 2. P1 trước khi mở đăng ký — Liên kết Google tự động theo email chưa được xác minh bởi ứng dụng

`backend/app/repositories/user_repository.py:26` tạo tài khoản mật khẩu với `is_verified=True`, không có bước xác minh quyền sở hữu email. `backend/app/services/oauth_flow_service.py:325` tìm tài khoản có cùng email và gắn Google identity vào tài khoản đó, không yêu cầu người dùng xác thực lại phương thức đăng nhập hiện có.

Đã kiểm tra riêng logic liên kết bằng Google claims giả lập đã xác minh: Google identity gắn vào tài khoản mật khẩu cùng email, mật khẩu trước đó tiếp tục đăng nhập được. Việc thử nghiệm này không đánh giá hay bỏ qua lớp xác thực ID token Google trên dịch vụ thật.

Nếu mở đăng ký cho mọi email, kẻ khác có thể đăng ký trước bằng email của nạn nhân. Sau khi nạn nhân đăng nhập Google, tài khoản bị dùng chung với mật khẩu của người đăng ký trước. Private beta hiện có mã mời gắn với email nên hạn chế kịch bản này; không được chỉ bỏ mã mời rồi mở công khai.

Khắc phục: xác minh email cho đăng ký mật khẩu; không tự liên kết chỉ dựa vào email. Luồng liên kết cần chứng minh quyền kiểm soát tài khoản hiện có, hoặc quy trình phục hồi quyền sở hữu rõ ràng.

### 3. P2 — Khôi phục mật khẩu Cloud chưa hoạt động nhưng giao diện vẫn cung cấp

`backend/app/services/auth_service.py:252` trả thông báo đã gửi hướng dẫn khi không ở chế độ development/test, nhưng nhánh đó không tạo hoặc gửi email. `reset_password` cũng trả 404 ngoài development/test. Giao diện ForgotPassword và ResetPassword vẫn cho người dùng bắt đầu quy trình.

Khắc phục: tích hợp email khôi phục với token một lần, thời hạn và giới hạn yêu cầu; hoặc tạm ẩn chức năng và công bố kênh hỗ trợ thực sự hoạt động. Không thông báo đã gửi thư nếu chưa gửi.

### 4. P2 — Chính sách chưa khớp chế độ công khai và khả năng vận hành

- `frontend/src/pages/TermsOfService.jsx:13` còn mô tả private beta, mã mời và tài khoản thử nghiệm. Giao diện đăng ký và landing cũng còn lời mời beta.
- `frontend/src/pages/PrivacyPolicy.jsx:24` mô tả mọi kết nối Google là để đồng bộ/đọc/gửi email, trong khi đăng nhập Google chỉ dùng OIDC; Gmail bị tắt trên Cloud. Cần tách rõ hai mục đích và công bố chức năng đang hoạt động.
- `frontend/src/pages/SecurityIncident.jsx:9` công bố SLA 1–2 giờ, 24 giờ, 72 giờ. Chưa có bằng chứng trực vận hành, cảnh báo, kênh gửi thông báo hoặc diễn tập để xác nhận thực hiện được các cam kết này.
- `frontend/src/pages/DataRetention.jsx:13` và `:32` khẳng định thu hồi Google token ngay. Code có thể nhận lỗi thu hồi và trả `google_revocation_failures`; không được hứa chắc quyền tại Google đã bị thu hồi khi chỉ xóa dữ liệu trong ứng dụng.
- Thời hạn dọn dữ liệu 30 ngày được công bố là mục tiêu thủ công, chưa có retention job. Cần xác định vòng đời cho dịch vụ công khai, bao gồm bản sao lưu, log và yêu cầu xóa.
- Chưa có operator/contact/subprocessor production thực tế được xác nhận trong lần rà soát này. Kênh hỗ trợ người không đăng nhập được cần hoạt động độc lập với biểu mẫu sau đăng nhập.

Khắc phục nội dung dựa trên chức năng và quy trình đã triển khai; cập nhật phiên bản chính sách khi thay đổi nội dung có ý nghĩa. Rà soát nghĩa vụ pháp lý riêng theo nơi vận hành và nhóm người dùng trước khi thu thập dữ liệu thật.

### 5. P2 — Hướng dẫn xoay khóa Fernet chưa có quy trình bảo toàn dữ liệu

`frontend/src/pages/SecurityIncident.jsx:12` hướng dẫn xoay `TOKEN_ENCRYPTION_KEY`. `backend/app/core/security.py:42` chỉ giữ một Fernet key. Thay khóa trực tiếp khiến OAuth token đã mã hóa bằng khóa cũ không giải mã được; `decrypt_token` trả chuỗi rỗng khi lỗi.

Khắc phục: quy trình chuyển khóa có giải mã/mã hóa lại hoặc key ring; khi khóa bị lộ phải có kế hoạch thu hồi và kết nối lại. Gmail đang tắt trên Cloud nên hiện chưa chứng minh có dữ liệu Gmail Cloud chịu tác động; vẫn cần sửa hướng dẫn trước khi dùng tính năng này.

### 6. P2 — Cần hoàn thiện khả năng chống lạm dụng và kiểm tra trên hạ tầng thật

- `backend/app/core/rate_limiter.py:11` chỉ giữ giới hạn trong bộ nhớ từng process, mất trạng thái sau restart và không chia sẻ giữa instance. `history` chưa có dọn khóa không còn dùng. Chưa đánh giá giới hạn request ở proxy/hosting thực tế.
- Frontend lưu cả access/refresh token trong localStorage. HTML email có DOMPurify và iframe sandbox, nhưng nếu có XSS trong cùng origin thì token vẫn có thể bị đọc; chưa thấy CSP cho toàn bộ frontend trong `frontend/vercel.json`. Đây là điểm tăng cường phòng vệ, chưa tái hiện được XSS.
- Chưa kiểm tra PostgreSQL/Neon thật, backup/restore, persistence sau redeploy, proxy/IP và bảo vệ trên URL triển khai. SQLite đạt test không chứng minh toàn bộ hành vi PostgreSQL.
- Cả đăng ký mật khẩu lẫn đăng ký Google mới hiện gọi kiểm tra mã mời. Chỉ đổi `ENVIRONMENT=production` chưa mở đăng ký công khai hoàn chỉnh.

## Các cơ chế đã thấy trong code

- Mật khẩu băm bcrypt; refresh token lưu dạng băm; OAuth token mã hóa Fernet.
- OAuth có state, PKCE, nonce, kiểm tra Google ID token và hạn phiên.
- Các bài kiểm tra hiện có bao gồm chặn truy cập dữ liệu khác tài khoản, allowlist, mã mời và consent.
- Cloud buộc PostgreSQL từ xa có TLS; CORS chỉ nhận HTTPS origin cấu hình chính xác.
- Gmail bị ép tắt trên Cloud; AI disabled theo cấu hình triển khai. Các endpoint kiểm tra consent riêng cho xử lý AI.
- HTML email được làm sạch, hiển thị trong iframe sandbox; ảnh từ xa mặc định bị chặn.
- Có API xóa dữ liệu theo người dùng, security headers và che query OAuth khỏi access log.

Đây là bằng chứng về các cơ chế cụ thể, không phải chứng nhận hệ thống không có lỗ hổng.

## Kiểm tra đã chạy trong lần rà soát

- 57 test đạt từ `test_private_beta_security.py`, `test_beta_runtime_config.py`, `test_invite_registration.py`, `test_beta_access_and_consent.py`; hai cảnh báo deprecation từ dependency.
- Hai thử nghiệm bổ sung trên SQLite độc lập xác nhận vấn đề refresh token sau đổi mật khẩu và hành vi liên kết Google theo email. Dùng tài khoản, claims và khóa tạo riêng cho thử nghiệm; không dùng database Cloud hoặc dữ liệu người dùng thật.
- Không sửa code chức năng, không mở đăng ký, không tạo tài nguyên hoặc triển khai Cloud.

## Thứ tự khắc phục đề xuất

1. Sửa thu hồi phiên và cơ chế xác minh/liên kết danh tính; bổ sung test cho kịch bản vừa tái hiện.
2. Hoàn thiện khôi phục tài khoản hoặc công bố giới hạn chính xác; chuyển giao diện và policy sang chế độ công khai.
3. Kiểm tra triển khai trên PostgreSQL riêng, backup/restore, phân quyền và chống lạm dụng; hoàn tất operator/contact/subprocessors thực tế.
4. Khi các mục trên đạt, mới mở đăng ký công khai. Tiếp tục giữ Gmail/AI Cloud tắt cho tới khi có phạm vi triển khai riêng.
