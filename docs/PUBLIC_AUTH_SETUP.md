# Đăng ký công khai và xác minh email

Trạng thái triển khai và kiểm tra thật mới nhất nằm trong
[DEPLOYMENT_STATUS.md](./DEPLOYMENT_STATUS.md).

## Phạm vi đồ án

Chủ dự án xác nhận đây là đồ án cuối kỳ, phi thương mại. Mục tiêu triển khai
là có bản demo online phục vụ trình bày và đánh giá học phần, giữ luồng đăng
ký email/mật khẩu kèm mã xác minh đã chọn. Không yêu cầu thuê luật sư như một
bước trong quy trình hoàn thành đồ án. Ưu tiên dữ liệu minh họa; Gmail và AI
trên Cloud tiếp tục tắt theo cấu hình hiện tại.

Các kiểm tra trước demo tập trung vào: cấu hình hosting và khóa bí mật đúng,
gửi/xác minh email thật khi bật đăng ký, phân quyền dữ liệu, migration và khả
năng lưu dữ liệu qua restart, cùng chính sách mô tả đúng giới hạn bản demo.
Các giới hạn chưa được kiểm chứng cần được nêu rõ trong báo cáo đồ án.

## Luồng được triển khai

1. Người dùng nhập email, mật khẩu và chấp thuận điều khoản/chính sách.
2. `POST /api/auth/register` tạo tài khoản chờ xác minh và gửi mã sáu chữ số.
   Không trả access/refresh token ở bước này.
3. Trình duyệt lưu email và `registration_token` trong sessionStorage, không lưu
   mật khẩu hay mã xác minh. `POST /api/auth/verify-email` nhận email, mã và bằng
   chứng này. Mã có hiệu lực mười phút, dùng một lần, tối đa năm lần nhập sai.
4. Xác minh thành công mới cho phép đăng nhập. Trình duyệt xóa bằng chứng tạm
   và chuyển tới trang đăng nhập.
5. Gửi lại mã phải có cùng bằng chứng và chờ ít nhất 60 giây; mã cũ mất hiệu lực.
   Nếu đóng trình duyệt hoặc mất bằng chứng, đăng ký lại. Đăng ký lại một tài
   khoản chưa xác minh thay cả mật khẩu và bằng chứng cũ, không kích hoạt mật
   khẩu do người khác đã đặt trước bằng email đó.

Google sign-in tạo tài khoản từ ID token đã xác minh, không cần mã mời ở chế độ
công khai. Tài khoản trùng email không tự liên kết: dùng phương thức đã tạo tài
khoản đó. Gmail vẫn bị tắt trên Cloud; các quyền đăng nhập chỉ là OIDC cơ bản.

## Phương án dùng miền web miễn phí

Chủ dự án chọn `*.vercel.app` và cung cấp email liên hệ công khai
`lekhanh051127@gmail.com`. Blueprint và mẫu production đã ghi nhận địa chỉ này.
Đây chưa phải bằng chứng đã xác thực sender hoặc đã gửi email thật.

`MAIL_PROVIDER=brevo` cho phép cấu hình email sender đã xác minh mà không buộc
website phải có domain riêng. Gửi bằng HTTPS API, không đăng nhập hộp thư Gmail
hay xin thêm quyền Gmail. Cần xác minh địa chỉ gửi trong Brevo, kích hoạt quyền
gửi transactional email và nhập `BREVO_API_KEY` trực tiếp vào Render. Không gửi
API key hoặc mật khẩu vào chat/Git.

Brevo công bố gói Free 300 thư/ngày. Khi gửi từ Gmail hoặc domain chưa xác thực,
Brevo có thể thay địa chỉ gửi bằng domain của họ; đây là giải pháp tạm thời,
không bảo đảm thư tới inbox. Cần thử mã xác minh và recovery với hộp thư thật
trước khi cho người khác đăng ký. Tài khoản và sender đã được thiết lập;
xác minh điện thoại, khóa API và gửi thư thật còn chờ theo DEPLOYMENT_STATUS.md.

Nguồn: [tạo sender](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email),
[giới hạn Free](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan),
[thay địa chỉ sender](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders),
[kích hoạt gửi transactional](https://help.brevo.com/hc/en-us/articles/115000188150-Troubleshooting-Issues-with-Brevo-SMTP).

Resend vẫn được hỗ trợ nếu sau này có domain gửi riêng đã xác minh.

## Cấu hình production

Giữ khóa trong dashboard Render, không gửi qua chat hoặc commit vào Git:

| Biến | Nội dung |
| --- | --- |
| `ENVIRONMENT` | `production` |
| `PUBLIC_REGISTRATION_ENABLED` | `true` |
| `MAIL_PROVIDER` | `brevo` cho cấu hình demo hiện tại, hoặc `resend` |
| `BREVO_API_KEY` | Khóa của tài khoản Brevo đã được kích hoạt gửi transactional |
| `RESEND_API_KEY` | Chỉ cần nếu chọn Resend, cùng domain gửi đã xác minh |
| `MAIL_FROM` | `MailPulse AI <lekhanh051127@gmail.com>` sau khi xác minh sender với Brevo |
| `FRONTEND_URL` | HTTPS origin của frontend, không có path |
| `DATABASE_URL` | PostgreSQL từ xa với TLS |
| `JWT_SECRET_KEY` | Giá trị ngẫu nhiên ít nhất 32 byte, Render tạo trong Blueprint |
| `TOKEN_ENCRYPTION_KEY` | Khóa Fernet ổn định qua restart |
| `RUN_DATABASE_MIGRATIONS` | `true` |
| `BETA_OPERATOR_NAME`, `BETA_CONTACT_EMAIL` | Đơn vị vận hành và email hỗ trợ hoạt động |
| `BETA_SUBPROCESSORS` | Công bố đúng vai trò/dữ liệu của Vercel, Render, Neon, provider email thực tế và Google nếu dùng đăng nhập Google |
| `BACKEND_REGION`, `BETA_DATABASE_PROVIDER`, `BETA_DATABASE_REGION` | Thông tin hạ tầng thực tế |

Các tên `BETA_*` được giữ để tương thích cấu hình cũ; ở chế độ public chúng là
thông tin công bố của dịch vụ. Không cần `BETA_ALLOWED_EMAILS` hoặc danh sách
invite. Cấu hình không có mail hợp lệ sẽ bị chặn trước migration/startup.

Chỉ cấu hình API gửi thư không tự chứng minh thư đã tới hộp thư. Cần xác minh
domain/sender, kiểm tra giới hạn gói, và cấu hình DNS theo dashboard của nhà
cung cấp. Không dùng địa chỉ gửi thử bị giới hạn người nhận để mở đăng ký cho
mọi người. Không có tài khoản mail/domain mới hoặc gói trả phí nào được tạo
trong công việc sửa code này.

API dùng HTTPS `POST https://api.brevo.com/v3/smtp/email` khi chọn Brevo,
hoặc `POST https://api.resend.com/emails` khi chọn Resend. Chỉ gửi địa chỉ người
nhận và nội dung xác minh/khôi phục, không truyền nội dung hộp thư Gmail.
Nguồn: [Brevo transactional email API](https://developers.brevo.com/reference/send-transac-email),
[Resend Send Email API](https://resend.com/docs/api-reference/emails/send-email).

## Bảo vệ phiên và khôi phục tài khoản

- `token_version` trên tài khoản tăng khi đổi/đặt lại mật khẩu. Access token
  và refresh token cũ đều bị từ chối; người dùng đăng nhập lại.
- Xoay refresh token dùng cập nhật có điều kiện trong database để chỉ một yêu
  cầu tiêu thụ token. Cần xác nhận thêm hành vi trên PostgreSQL thật.
- Khôi phục mật khẩu gửi liên kết một lần có hiệu lực 30 phút. Token nằm trong
  fragment URL, được lấy ra rồi xóa khỏi thanh địa chỉ. Backend chỉ lưu hash;
  response production không trả token. Có thời gian chờ gửi lại theo tài khoản.
- Authentication responses dùng `Cache-Control: no-store`. Mã, token và body
  lỗi từ nhà cung cấp email không được ghi log.
- Không đổi khóa Fernet trực tiếp với dữ liệu còn mã hóa bằng khóa cũ: cần
  quy trình chuyển khóa hoặc thu hồi và kết nối lại.

## Giới hạn còn lại cần xác nhận trước khi mở dịch vụ

Kiểm tra local ngày 13/12/2026: toàn bộ 136 test backend đạt; sau đó 35 test
liên quan được chạy lại sau các chỉnh sửa cuối (gồm bốn trường hợp lỗi mail
provider mới) đều đạt. Production frontend build thành công. Trình duyệt local
đã đi qua đăng ký → nhập mã → đăng nhập → vào hộp thư với dữ liệu và thư giả
lập. Alembic PostgreSQL SQL offline biên dịch thành công; chưa kết nối database
PostgreSQL thật. Git whitespace check đạt với quy tắc CRLF của Windows.

- Email delivery trong test là giả lập. Phải kiểm tra thư thật, mã sai/hết hạn,
  resend và recovery trên một hộp thư do chủ dự án kiểm soát.
- Migration thêm cột phiên/xác minh. Đã có migration version tiếp theo; không
  tự stamp một database cũ chưa version hóa. Kiểm tra trên PostgreSQL riêng và
  thử backup/restore trước khi dùng dữ liệu thật.
- Frontend còn dùng localStorage cho JWT. CSP và làm sạch HTML giảm nguy cơ
  XSS nhưng không làm token trở thành HttpOnly. Cần tiếp tục đánh giá mô hình
  cookie/BFF nếu chuyển sang dịch vụ chứa dữ liệu nhạy cảm.
- Rate limiter có giới hạn bộ nhớ và dọn khóa hết hạn nhưng vẫn chỉ chia sẻ
  trong một process. Xác nhận proxy IP, giới hạn edge và chống spam tài khoản
  trên URL hosting. Không triển khai nhiều instance mà dựa vào limiter này
  như giới hạn dùng chung.
- Chưa có tác vụ tự động xóa tài khoản chờ xác minh hoặc dữ liệu theo lịch.
  Không công bố “tự xóa sau 30 ngày”. Code xóa tài khoản xóa cả dữ liệu xác
  minh/khôi phục trong bản ghi users; log/backup nhà cung cấp có vòng đời riêng.
- Nội dung policy đã sửa về phạm vi đăng ký, mail provider và giới hạn SLA.
  Đây không phải kết luận tuân thủ pháp luật; operator, contact và danh sách
  nhà cung cấp cần được điền đúng trước khi nhận người dùng thật.
