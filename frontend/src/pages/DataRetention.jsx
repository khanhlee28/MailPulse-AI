import React from 'react'
import { Clock, Database, KeyRound, Trash2 } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function DataRetention() {
  const disclosure = usePublicDisclosure()
  const retentionDays = disclosure.retention_days || 30

  const sections = [
    {
      icon: KeyRound,
      title: '1. OAuth Tokens & Phiên đăng nhập',
      items: [
        'Khi bạn bấm Ngắt kết nối Gmail (DELETE /api/connected-accounts/{id}), backend lập tức gọi API thu hồi token của Google (oauth2.googleapis.com/revoke) và xóa trắng access/refresh token đã mã hóa khỏi bảng connected_accounts.',
        'OAuthTransaction (state, PKCE challenge, authorization code tạm) tự động hết hạn sau 10 phút và bị dọn dẹp khi khởi tạo phiên OAuth mới.',
        'Access token JWT có thời hạn 60 phút; Refresh token hết hạn sau 7 ngày và bị thu hồi ngay khi đăng xuất hoặc xoay vòng token.',
      ],
    },
    {
      icon: Database,
      title: '2. Cache Email, Nháp & Kết quả AI',
      items: [
        'Nội dung email đồng bộ, nhãn, metadata tệp đính kèm, bản nháp và kết quả phân tích AI được lưu trong PostgreSQL để phục vụ hiển thị hộp thư hợp nhất.',
        'Lưu ý minh bạch: ngắt kết nối một hộp thư Gmail sẽ thu hồi token ngay nhưng giữ lại dữ liệu đã cache để bạn xem lại, cho tới khi bạn thực hiện xóa toàn bộ dữ liệu.',
        `Thời hạn lưu giữ mục tiêu sau khi kết thúc đợt thử nghiệm Beta: tối đa ${retentionDays} ngày (do quản trị viên thực hiện dọn dẹp thủ công; hiện chưa có cron job tự động xóa theo tuổi bản ghi — automatic_retention_enforced: ${String(Boolean(disclosure.automatic_retention_enforced))}).`,
      ],
    },
    {
      icon: Trash2,
      title: '3. Cơ chế xóa toàn bộ dữ liệu tức thì (DELETE /api/beta/my-data)',
      items: [
        'Bạn có thể tự xóa toàn bộ tài khoản và dữ liệu ngay lập tức từ mục Cài đặt tài khoản (/profile hoặc /settings/accounts).',
        'Khi kích hoạt, backend thu hồi toàn bộ Google OAuth tokens liên kết và xóa cứng: connected_accounts, email_messages, email_threads, email_attachments, email_labels, email_drafts, email_analysis, extracted_actions, deadlines, personas, sync_states, refresh_tokens, google_identities, oauth_transactions, beta_consents, beta_feedback, audit_logs và users.',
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
