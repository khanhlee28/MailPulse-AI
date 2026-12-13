import React from 'react'
import { Cookie, Database, HardDrive, ShieldCheck, ShieldOff } from 'lucide-react'
import LegalLayout from '../components/LegalLayout'

export default function CookiePolicy() {
  const sections = [
    {
      icon: Cookie,
      title: '1. Chính sách Cookie (Không sử dụng Cookie theo dõi)',
      items: [
        'MailPulse AI hiện không sử dụng cookie quảng cáo, cookie phân tích hành vi bên thứ ba hay cookie theo dõi xuyên trang (cross-site tracking).',
        'Khi người dùng bấm "Hiển thị hình ảnh" trong nội dung email HTML, trình duyệt tải ảnh trực tiếp từ máy chủ ảnh bên ngoài; mặc định toàn bộ ảnh từ xa bị chặn để ngăn pixel theo dõi.',
      ],
    },
    {
      icon: HardDrive,
      title: '2. Dữ liệu lưu trong localStorage của trình duyệt',
      items: [
        'mailpulse_access_token: JWT Access Token (hiệu lực 60 phút) dùng để xác thực các yêu cầu API.',
        'mailpulse_refresh_token: JWT Refresh Token (hiệu lực 7 ngày) dùng để cấp lại cặp token mới; phía backend lưu dạng băm SHA-256 và thu hồi khi đăng xuất.',
        'mailpulse_user: thông tin hồ sơ hiển thị cơ bản (email, họ tên, trạng thái AI Opt-in) để giữ giao diện ổn định khi tải lại trang.',
        'mailpulse_theme: tùy chọn giao diện Sáng / Tối / Theo hệ thống (light / dark / system).',
      ],
    },
    {
      icon: Database,
      title: '3. Dữ liệu tạm thời trong sessionStorage',
      items: [
        'mailpulse_registration: email và bằng chứng ràng buộc lần đăng ký với trình duyệt; không lưu mật khẩu hay mã xác minh. Xóa khi xác minh thành công, đăng ký lại hoặc đóng phiên trình duyệt.',
        'mailpulse_oauth_login_<state> và mailpulse_oauth_connect_<state>: lưu tạm browser_nonce và PKCE code_verifier nhằm ràng buộc phiên đăng nhập/liên kết Google OAuth với đúng trình duyệt khởi tạo.',
        'Các khóa này bị xóa ngay lập tức sau khi hoàn tất hoặc hủy luồng OAuth và hết hạn trên backend sau tối đa 10 phút.',
      ],
    },
    {
      icon: ShieldOff,
      title: '4. Lưu ý bảo mật & Cách tự dọn lưu trữ trình duyệt',
      items: [
        'JWT hiện lưu ở localStorage và có thể bị truy cập bởi mã chạy trong cùng website nếu có lỗi XSS. Ứng dụng áp dụng làm sạch HTML và CSP; vẫn cần tránh tiện ích không rõ nguồn gốc và không đăng nhập trên máy công cộng.',
        'Khi bạn bấm Đăng xuất hoặc Xóa tài khoản & dữ liệu, hệ thống xóa các khóa phiên khỏi localStorage; bạn cũng có thể xóa thủ công trong phần Site Data / Application Storage của trình duyệt bất kỳ lúc nào.',
      ],
    },
  ]

  return (
    <LegalLayout
      title="Chính sách Cookie & Lưu trữ Trình duyệt"
      subtitle="Minh bạch việc không dùng cookie theo dõi và chi tiết từng khóa dữ liệu lưu trong localStorage / sessionStorage trên trình duyệt của bạn."
      badgeLabel="Cookie & Lưu trữ cục bộ"
      icon={ShieldCheck}
      policyId="cookie"
    >
      <div className="privacy-grid">
        {sections.map((section) => {
          const CardIcon = section.icon
          return (
            <article key={section.title} className="privacy-card glass-panel">
              <div className="privacy-card-head">
                <span className="privacy-card-icon">
                  <CardIcon size={18} />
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
    </LegalLayout>
  )
}
