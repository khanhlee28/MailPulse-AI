import React from 'react'
import { Server } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function Subprocessors() {
  const disclosure = usePublicDisclosure()

  return (
    <LegalLayout
      title="Danh sách Bên xử lý dữ liệu (Subprocessors)"
      subtitle="Minh bạch vai trò, phạm vi dữ liệu tiếp nhận và vị trí hạ tầng của các nhà cung cấp tham gia vận hành MailPulse AI."
      badgeLabel="Hạ tầng & Bên thứ ba"
      icon={Server}
      policyId="subprocessors"
    >
      {Array.isArray(disclosure.subprocessors) && disclosure.subprocessors.length > 0 ? (
        <div className="privacy-card glass-panel">
          <h2>Các bên xử lý được khai báo</h2>
          <ul>
            {disclosure.subprocessors.map((processor) => (
              <li key={processor}>{processor}</li>
            ))}
          </ul>
          {disclosure.ai_status === 'disabled' && (
            <p>AI đang tắt; không có dữ liệu email được gửi tới bộ xử lý AI.</p>
          )}
        </div>
      ) : (
        <div className="legal-callout glass-panel" role="alert">
          Chưa có danh sách bên xử lý được xác minh từ cấu hình backend. Không kết nối Gmail cho tới khi danh sách này được công bố.
        </div>
      )}
    </LegalLayout>
  )
}
