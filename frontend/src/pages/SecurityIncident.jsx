import React from 'react'
import { Activity, Bell, LockKeyhole, ShieldAlert } from 'lucide-react'
import LegalLayout from '../components/LegalLayout'

export default function SecurityIncident() {
  const sections = [
    {
      icon: LockKeyhole,
      title: '1. Cô lập & Ngăn chặn khẩn cấp (1–2 giờ)',
      items: [
        'Ngay khi phát hiện hoặc nhận báo cáo nghi ngờ lộ lọt thông tin xác thực, quản trị viên tiến hành cô lập tài khoản bị ảnh hưởng, thu hồi Google OAuth token và làm mới Refresh Token.',
        'Nếu liên quan tới khóa hệ thống, tiến hành xoay vòng JWT_SECRET_KEY (vô hiệu hóa toàn bộ phiên JWT đang mở) và TOKEN_ENCRYPTION_KEY (khóa mã hóa Fernet), đồng thời tạm khóa truy cập endpoint bị ảnh hưởng.',
      ],
    },
    {
      icon: Activity,
      title: '2. Điều tra & Khắc phục kỹ thuật (Trong vòng 24 giờ)',
      items: [
        'Kiểm tra nhật ký bảo mật (audit_logs), lịch sử oauth_transactions và log truy cập trên Render để xác định phạm vi IP, thời điểm và dữ liệu bị tác động.',
        'Phát hành bản vá mã nguồn, siết lại cấu hình CORS/Rate Limiter/Proxy và kiểm tra tính toàn vẹn dữ liệu trên PostgreSQL.',
      ],
    },
    {
      icon: Bell,
      title: '3. Thông báo minh bạch tới người dùng (Trong vòng 72 giờ)',
      items: [
        'Gửi thông báo trực tiếp qua email đăng ký tới tất cả người dùng/tester bị ảnh hưởng trong vòng tối đa 72 giờ kể từ khi xác nhận sự cố.',
        'Nội dung thông báo nêu rõ: thời điểm xảy ra, nhóm dữ liệu bị ảnh hưởng (nếu có), biện pháp đã khắc phục và hướng dẫn người dùng tự thu hồi quyền ứng dụng hoặc đổi mật khẩu.',
      ],
    },
    {
      icon: ShieldAlert,
      title: '4. Kênh tiếp nhận báo cáo sự cố',
      items: [
        'Tester và người dùng có thể báo cáo dấu hiệu bất thường ngay qua biểu mẫu Phản hồi Beta trong mục Cài đặt tài khoản (/settings/accounts) hoặc liên hệ trực tiếp quản trị viên vận hành đợt thử nghiệm.',
      ],
    },
  ]

  return (
    <LegalLayout
      title="Quy trình Xử lý Sự cố Bảo mật"
      subtitle="Cam kết các mốc thời gian ứng phó, cô lập rủi ro, khắc phục kỹ thuật và thông báo minh bạch khi xảy ra sự cố bảo mật."
      badgeLabel="Ứng phó Sự cố (SLA)"
      icon={ShieldAlert}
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
