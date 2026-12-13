import React from 'react'
import { Clock, Database, KeyRound, Trash2 } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function DataRetention() {
  const disclosure = usePublicDisclosure()

  const sections = [
    {
      icon: KeyRound,
      title: '1. OAuth Tokens & Phiên đăng nhập',
      items: [
        'Khi bạn bấm Ngắt kết nối Gmail, backend xóa token lưu trong ứng dụng và thử thu hồi quyền tại Google. Nếu Google không xác nhận thu hồi, bạn cần tự thu hồi quyền trong Google Account.',
        'OAuthTransaction (state, PKCE challenge, authorization code tạm) tự động hết hạn sau 10 phút và bị dọn dẹp khi khởi tạo phiên OAuth mới.',
        'Access token JWT có thời hạn 60 phút; Refresh token hết hạn sau 7 ngày và bị thu hồi ngay khi đăng xuất hoặc xoay vòng token.',
      ],
    },
    {
      icon: Database,
      title: '2. Cache Email, Nháp & Kết quả AI',
      items: [
        'Nội dung email đồng bộ, nhãn, metadata tệp đính kèm, bản nháp và kết quả phân tích AI được lưu trong PostgreSQL để phục vụ hiển thị hộp thư hợp nhất.',
        'Ngắt kết nối Gmail giữ lại dữ liệu email đã cache cho đến khi bạn xóa dữ liệu. Xóa token trong ứng dụng không tự chứng minh rằng Google đã thu hồi quyền thành công.',
        disclosure.retention_statement,
      ],
    },
    {
      icon: Trash2,
      title: '3. Cơ chế xóa toàn bộ dữ liệu tức thì (DELETE /api/beta/my-data)',
      items: [
        'Bạn có thể tự xóa toàn bộ tài khoản và dữ liệu ngay lập tức từ mục Cài đặt tài khoản (/profile hoặc /settings/accounts).',
        'Backend thử thu hồi Google OAuth tokens rồi xóa các dữ liệu gắn tài khoản trong database ứng dụng. Kết quả có thể báo số lần thu hồi Google thất bại. Bản sao lưu và log do nhà cung cấp lưu không bị xóa tức thì bởi thao tác này.',
        'Riêng bảng lịch sử đồng ý AI (ai_processing_consent_events) được ẩn danh hóa (đặt user_id = NULL) để lưu dấu vết kiểm toán tuân thủ mà không còn gắn với danh tính của bạn.',
      ],
    },
    {
      icon: Clock,
      title: '4. Hướng dẫn thu hồi quyền độc lập từ phía Google',
      items: [
        'Ngoài nút ngắt kết nối/xóa dữ liệu trong MailPulse AI, bạn luôn có thể vào Google Account → Security → Third-party apps & services để thu hồi quyền truy cập của MailPulse AI bất kỳ lúc nào.',
      ],
    },
  ]

  return (
    <LegalLayout
      title="Chính sách Lưu trữ & Xóa dữ liệu"
      subtitle="Mô tả chính xác vòng đời OAuth token, email cache trong PostgreSQL, giới hạn tự động hóa hiện tại và cách xóa sạch dữ liệu ngay lập tức."
      badgeLabel="Vòng đời & Xóa Dữ liệu"
      icon={Clock}
      policyId="data_retention"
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
