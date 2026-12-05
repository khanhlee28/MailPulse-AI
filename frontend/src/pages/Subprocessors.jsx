import React from 'react'
import { Server } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function Subprocessors() {
  const disclosure = usePublicDisclosure()

  const rows = [
    {
      name: 'Google LLC (Google OAuth 2.0 & Gmail API)',
      role: 'Xác thực danh tính, đồng bộ thư, lưu nháp và gửi email theo lệnh người dùng',
      data: 'OAuth tokens, địa chỉ Gmail, nội dung & metadata thư trong phạm vi gmail.readonly và gmail.compose',
      region: 'Hạ tầng Google Cloud toàn cầu',
    },
    {
      name: 'Render',
      role: 'Lưu trữ và vận hành Backend API (FastAPI)',
      data: 'Request API, session JWT, dữ liệu email đang xử lý trong bộ nhớ và log truy cập kỹ thuật (đã che tham số OAuth callback)',
      region: disclosure.backend_host_region || 'Singapore',
    },
    {
      name: disclosure.database_provider || 'Neon / Render PostgreSQL',
      role: 'Cơ sở dữ liệu quan hệ lưu trữ trạng thái hệ thống',
      data: 'Tài khoản người dùng, OAuth token đã mã hóa Fernet, email cache, bản nháp, phân tích AI (nếu bật), audit_logs và lịch sử đồng ý',
      region: disclosure.database_region || 'Singapore',
    },
    {
      name:
        disclosure.ai_provider === 'ollama'
          ? `Ollama Self-Hosted (${disclosure.ai_endpoint || 'Configured HTTPS Endpoint'})`
          : `Bộ xử lý AI đang cấu hình (${disclosure.ai_provider || 'mock'})`,
      role: 'Phân tích tóm tắt, phân loại, trích xuất deadline và gợi ý phản hồi (CHỈ chạy khi người dùng bật Opt-in)',
      data: 'Tiêu đề, người gửi và nội dung văn bản thuần của email (giới hạn độ dài theo cấu hình)',
      region:
        disclosure.ai_provider === 'ollama'
          ? 'Máy chủ Ollama riêng do đơn vị vận hành chỉ định'
          : 'Xử lý trực tiếp trên Backend API (không truyền sang LLM bên ngoài)',
    },
  ]

  return (
    <LegalLayout
      title="Danh sách Bên xử lý dữ liệu (Subprocessors)"
      subtitle="Minh bạch vai trò, phạm vi dữ liệu tiếp nhận và vị trí hạ tầng của các nhà cung cấp tham gia vận hành MailPulse AI."
      badgeLabel="Hạ tầng & Bên thứ ba"
      icon={Server}
    >
      <div className="privacy-card glass-panel" style={{ overflowX: 'auto' }}>
        <table className="legal-table">
          <thead>
            <tr>
              <th>Bên xử lý / Hạ tầng</th>
              <th>Vai trò kỹ thuật</th>
              <th>Dữ liệu tiếp nhận</th>
              <th>Khu vực lưu trữ / xử lý</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td>
                  <strong>{row.name}</strong>
                </td>
                <td>{row.role}</td>
                <td>{row.data}</td>
                <td>{row.region}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {Array.isArray(disclosure.subprocessors) && disclosure.subprocessors.length > 0 && (
        <div className="legal-callout glass-panel" style={{ marginTop: 16 }}>
          <strong>Danh sách khai báo từ cấu hình triển khai hiện tại:</strong>{' '}
          {disclosure.subprocessors.join(' · ')}
        </div>
      )}
    </LegalLayout>
  )
}
