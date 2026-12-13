import React from 'react'
import { Activity, Bell, LockKeyhole, ShieldAlert } from 'lucide-react'
import LegalLayout from '../components/LegalLayout'
import { usePublicDisclosure } from '../components/LegalLayout'

export default function SecurityIncident() {
  const disclosure = usePublicDisclosure()
  const sections = [
    {
      icon: LockKeyhole,
      title: '1. Tiếp nhận và cô lập sự cố',
      items: [
        'Ngay khi phát hiện hoặc nhận báo cáo nghi ngờ lộ lọt thông tin xác thực, quản trị viên tiến hành cô lập tài khoản bị ảnh hưởng, thu hồi Google OAuth token và làm mới Refresh Token.',
        'Nếu khóa hệ thống bị lộ, đơn vị vận hành cần thu hồi phiên và thực hiện kế hoạch thay khóa. Khóa Fernet cần quy trình giải mã/mã hóa lại hoặc yêu cầu kết nối lại; thay khóa trực tiếp có thể làm token đã lưu không đọc được.',
      ],
    },
    {
      icon: Activity,
      title: '2. Điều tra và khắc phục',
      items: [
        'Kiểm tra nhật ký bảo mật (audit_logs), lịch sử oauth_transactions và log truy cập trên Render để xác định phạm vi IP, thời điểm và dữ liệu bị tác động.',
        'Phát hành bản vá mã nguồn, siết lại cấu hình CORS/Rate Limiter/Proxy và kiểm tra tính toàn vẹn dữ liệu trên PostgreSQL.',
      ],
    },
    {
      icon: Bell,
      title: '3. Thông báo tới người dùng',
      items: [
        'Đơn vị vận hành đánh giá phạm vi ảnh hưởng và thông báo cho người dùng qua email/kênh liên hệ đã công bố, theo nghĩa vụ áp dụng cho sự cố. Chưa có cam kết thời gian phản hồi hoặc SLA đã được kiểm chứng.',
        'Nội dung thông báo nêu rõ: thời điểm xảy ra, nhóm dữ liệu bị ảnh hưởng (nếu có), biện pháp đã khắc phục và hướng dẫn người dùng tự thu hồi quyền ứng dụng hoặc đổi mật khẩu.',
      ],
    },
    {
      icon: ShieldAlert,
      title: '4. Kênh tiếp nhận báo cáo sự cố',
      items: [
        `Báo cáo dấu hiệu bất thường tới: ${disclosure.contact_email || 'Chưa có email hỗ trợ được xác minh từ backend; cần hoàn tất trước khi mở dịch vụ.'} Không gửi mật khẩu, mã xác minh hoặc OAuth token trong báo cáo.`,
      ],
    },
  ]

  return (
    <LegalLayout
      title="Quy trình Xử lý Sự cố Bảo mật"
      subtitle="Quy trình tiếp nhận, xử lý và thông báo sự cố; chưa có cam kết SLA."
      badgeLabel="Ứng phó sự cố"
      icon={ShieldAlert}
      policyId="security_incident"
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
