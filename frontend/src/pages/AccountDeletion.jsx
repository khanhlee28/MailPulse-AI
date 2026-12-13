import React from 'react'
import { Link } from 'react-router-dom'
import { Database, ExternalLink, Trash2 } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function AccountDeletion() {
  const disclosure = usePublicDisclosure()
  const supportContact =
    disclosure.contact_email ||
    disclosure.support_contact ||
    'Biểu mẫu Phản hồi Beta trong Cài đặt tài khoản'

  return (
    <LegalLayout
      title="Xóa tài khoản & yêu cầu xóa dữ liệu"
      subtitle="Hướng dẫn tự xóa tài khoản và dữ liệu đã lưu trong MailPulse AI."
      badgeLabel="Yêu cầu xóa dữ liệu"
      icon={Trash2}
      policyId="account_deletion"
    >
      <div className="privacy-grid">
        <article className="privacy-card glass-panel">
          <div className="privacy-card-head">
            <span className="privacy-card-icon">
              <Trash2 size={18} />
            </span>
            <h2>Xóa tài khoản và dữ liệu</h2>
          </div>
          <p>
            Trong Cài đặt tài khoản, chọn xóa tài khoản và xác nhận thao tác.
            Thao tác này không thể hoàn tác; tài khoản và dữ liệu MailPulse AI
            được liên kết với tài khoản sẽ bị xóa. Một số bản ghi consent có
            thể được ẩn danh thay vì xóa, theo chính sách lưu trữ dữ liệu.
          </p>
          <p>
            MailPulse AI sẽ thử thu hồi quyền Google OAuth. Bạn cũng có thể
            chủ động thu hồi quyền trực tiếp trong Google Account.
          </p>
          <Link to="/profile" className="btn btn-primary">
            Mở Cài đặt tài khoản
          </Link>
        </article>

        <article className="privacy-card glass-panel">
          <div className="privacy-card-head">
            <span className="privacy-card-icon">
              <Database size={18} />
            </span>
            <h2>Dữ liệu và yêu cầu hỗ trợ</h2>
          </div>
          <p>
            Dữ liệu được lưu, thời hạn lưu giữ và cách xử lý khi ngắt kết nối
            Gmail được mô tả trong chính sách lưu trữ dữ liệu.
          </p>
          <p>
            Nếu không thể đăng nhập để tự xóa dữ liệu, hãy liên hệ:{' '}
            <strong>{supportContact}</strong>.
          </p>
          <p>
            Bạn cũng có thể thu hồi quyền truy cập của MailPulse AI trong Google
            Account:
          </p>
          <a
            className="btn btn-secondary"
            href="https://myaccount.google.com/connections"
            target="_blank"
            rel="noopener noreferrer"
          >
            Quản lý quyền truy cập Google
            <ExternalLink size={15} aria-hidden="true" />
          </a>
          <p style={{ marginTop: 16 }}>
            <Link to="/data-retention">Xem Chính sách Lưu trữ &amp; Xóa dữ liệu</Link>
          </p>
        </article>
      </div>
    </LegalLayout>
  )
}
