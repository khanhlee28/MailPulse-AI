import React from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Database,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

const sections = [
  {
    icon: UserCheck,
    title: '1. Phạm vi Private Beta (3–5 người thử nghiệm)',
    items: [
      'Private Beta chỉ cho phép từ 3 đến 5 địa chỉ email được cấu hình trong BETA_ALLOWED_EMAILS. Nếu bật invite, mã mời phải gắn email nằm trong allowlist và chỉ dùng một lần.',
      'Email tester cũng phải được thêm vào Test Users trên Google Cloud OAuth khi ứng dụng ở chế độ Testing.',
      'Môi trường Beta, PostgreSQL, credentials và log phải tách biệt với development và production; vùng lưu trữ thực tế được hiển thị trong thông báo consent trước khi kết nối Gmail.',
      'Consent phiên bản beta-v1.0 được lưu cùng thời điểm chấp thuận; thay đổi phiên bản chính sách yêu cầu tester chấp thuận lại.',
    ],
  },
  {
    icon: Database,
    title: '2. Dữ liệu được thu thập và mục đích sử dụng',
    items: [
      'Thông tin tài khoản MailPulse AI: địa chỉ email đăng ký, họ tên hiển thị, mật khẩu được băm một chiều bằng thuật toán bcrypt (không bao giờ lưu mật khẩu dạng rõ).',
      'Thông tin liên kết Google / Gmail: Google subject ID, địa chỉ Gmail, tên hiển thị, phạm vi quyền đã cấp (scopes) và OAuth access/refresh token được mã hóa đối xứng bằng Fernet trước khi lưu vào cơ sở dữ liệu.',
      'Dữ liệu email phục vụ tính năng hộp thư hợp nhất: tiêu đề, người gửi/người nhận, trích đoạn (snippet), nội dung văn bản/HTML, nhãn thư và metadata tệp đính kèm (tên file, MIME type, kích thước).',
      'Dữ liệu AI trích xuất & nháp thư: tóm tắt email, phân loại ưu tiên, danh sách việc cần làm, deadline, persona và các bản nháp thư do bạn tạo.',
      'Nhật ký bảo mật (Audit Logs): ghi nhận các sự kiện quan trọng như đăng ký, đăng nhập thành công/thất bại, làm mới phiên, kết nối/ngắt kết nối Gmail, tạo/gửi nháp cùng địa chỉ IP và User-Agent để phát hiện truy cập bất thường.',
    ],
  },
  {
    icon: KeyRound,
    title: '3. Quyền truy cập Google OAuth & Cam kết kiểm soát gửi thư',
    items: [
      'Đăng nhập bằng Google chỉ yêu cầu quyền nhận dạng cơ bản: openid, email, profile.',
      'Kết nối hộp thư Gmail chỉ yêu cầu hai quyền tối thiểu: gmail.readonly (đọc và đồng bộ thư) và gmail.compose (tạo nháp và gửi thư khi bạn xác nhận). Hệ thống không xin quyền xóa toàn bộ hộp thư (mail.google.com).',
      'Không tự động gửi email: AI chỉ tạo gợi ý hoặc bản nháp. Mọi hành động gửi thư đi đều yêu cầu bạn kiểm tra và bấm xác nhận thủ công trên giao diện.',
      'Quá trình xác thực OAuth sử dụng PKCE (S256), browser nonce, OIDC nonce và state chống CSRF hết hạn sau 10 phút; authorization code được mã hóa tạm thời trên máy chủ và chỉ trao đổi khi khớp đúng trình duyệt khởi tạo.',
    ],
  },
  {
    icon: EyeOff,
    title: '4. Xử lý AI & Chính sách không chia sẻ bên thứ ba',
    items: [
      'Private Beta dùng AI_PROVIDER=ollama; endpoint Ollama đang cấu hình được hiển thị trong consent notice và badge Private Beta.',
      'Nội dung email được gửi tới máy chủ Ollama do đơn vị vận hành cấu hình. Nếu Ollama không khả dụng, hệ thống báo lỗi thay vì âm thầm chuyển sang Mock.',
      'Nội dung email được đánh dấu là dữ liệu không tin cậy (untrusted data) trong prompt để phòng chống tấn công Prompt Injection. MailPulse AI không bán, cho thuê hoặc dùng email của bạn để huấn luyện mô hình công khai.',
      'Email không tự động tải ảnh bên ngoài. Bạn có thể chủ động bấm “Hiển thị hình ảnh”; thao tác này có thể tiết lộ địa chỉ IP/thời điểm xem cho máy chủ ảnh.',
    ],
  },
  {
    icon: LockKeyhole,
    title: '5. Bảo vệ phiên, mã hóa & các giới hạn hiện tại của bản Beta',
    items: [
      'Mật khẩu băm bằng bcrypt; refresh token được băm SHA-256 khi lưu DB và xoay vòng (rotate) mỗi lần cấp mới; OAuth token của Gmail được mã hóa bằng Fernet (AES-128-CBC + HMAC-SHA256).',
      'Kết nối giữa trình duyệt, Frontend (Vercel) và Backend API (Render) sử dụng HTTPS; CORS chỉ cho phép origin HTTPS đã cấu hình; Swagger/OpenAPI bị tắt ở môi trường beta/production.',
      'JWT access/refresh token hiện lưu trong localStorage của trình duyệt; vì vậy tester cần tránh extension không tin cậy và chỉ dùng hộp thư phụ.',
      'Thời hạn lưu tối đa được cấu hình trong consent notice (14–30 ngày sau khi pilot kết thúc). Bạn có thể yêu cầu xóa ngay bằng nút xóa toàn bộ dữ liệu Beta trong Cài đặt tài khoản.',
    ],
  },
  {
    icon: ShieldAlert,
    title: '6. Khuyến cáo dành cho tester & Quyền thu hồi dữ liệu',
    items: [
      'Vui lòng sử dụng tài khoản Gmail phụ hoặc hộp thư thử nghiệm. Không kết nối Gmail chứa mật khẩu, thông tin ngân hàng, hợp đồng mật hoặc dữ liệu không thể thay thế.',
      'Bạn có thể ngắt kết nối từng tài khoản Gmail ngay trong mục Cài đặt tài khoản (hệ thống sẽ thu hồi token với Google và xóa token lưu trữ) hoặc tự thu hồi quyền ứng dụng tại Google Account → Security → Third-party apps.',
      'Nút “Ngắt kết nối Gmail & Xóa toàn bộ dữ liệu thử nghiệm” sẽ thu hồi Google token, xóa tài khoản và dữ liệu liên quan trên hệ thống. Kết quả thu hồi Google được báo rõ nếu Google không xác nhận.',
      'Bạn có thể gửi lỗi/góp ý bằng nút Beta trong Cài đặt tài khoản. Chỉ gửi thông tin cần thiết; không dán nội dung email nhạy cảm vào phản hồi.',
    ],
  },
]

export default function PrivacyPolicy() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="privacy-page">
      <div className="privacy-container">
        <header className="privacy-header">
          <Link to={isAuthenticated ? '/inbox' : '/'} className="privacy-back-link">
            <ArrowLeft size={16} />
            {isAuthenticated ? 'Quay lại hộp thư' : 'Về trang chủ'}
          </Link>
          <div className="privacy-brand">
            <span className="privacy-brand-mark">
              <Mail size={18} />
            </span>
            <span>MailPulse AI · Private Beta</span>
          </div>
        </header>

        <section className="privacy-hero glass-panel">
          <div className="privacy-badge">
            <ShieldCheck size={15} />
            Chính sách Bảo mật & Quyền riêng tư · Phiên bản Beta (3–5 testers)
          </div>
          <h1>Minh bạch dữ liệu & An toàn khi thử nghiệm MailPulse AI</h1>
          <p>
            Tài liệu này mô tả rõ dữ liệu nào được MailPulse AI thu thập, cách OAuth 2.0 và mã hóa
            bảo vệ hộp thư của bạn, cũng như các giới hạn kỹ thuật của môi trường thử nghiệm nội bộ.
          </p>
        </section>

        <div className="privacy-grid">
          {sections.map((section) => {
            const Icon = section.icon
            return (
              <article key={section.title} className="privacy-card glass-panel">
                <div className="privacy-card-head">
                  <span className="privacy-card-icon">
                    <Icon size={18} />
                  </span>
                  <h2>{section.title}</h2>
                </div>
                <ul>
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>

        <footer className="privacy-footer">
          <span>Cập nhật lần cuối: 12/2026 · MailPulse AI Private Beta</span>
          <div className="privacy-footer-actions">
            <Link to="/login">Đăng nhập</Link>
            <Link to="/register">Đăng ký bằng mã mời</Link>
          </div>
        </footer>
      </div>
    </div>
  )
}
