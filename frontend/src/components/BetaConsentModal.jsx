import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle, X } from 'lucide-react'
import { betaService } from '../services/betaService'

const sectionStyle = {
  borderBottom: '1px solid var(--border-default)',
  padding: '12px 0',
}

export default function BetaConsentModal({ disclosure, policyVersion, onClose, onContinue }) {
  const [accepted, setAccepted] = useState(false)
  const [saved, setSaved] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isContinuing, setIsContinuing] = useState(false)
  const [error, setError] = useState('')

  const handleAcceptanceChange = async (event) => {
    const checked = event.target.checked
    setAccepted(checked)
    setSaved(false)
    setError('')
    if (!checked) return

    setIsSaving(true)
    try {
      await betaService.acceptConsent()
      setSaved(true)
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail ||
          'Không thể lưu xác nhận. Vui lòng thử lại trước khi kết nối Gmail.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleContinue = async () => {
    if (!accepted || !saved || isContinuing) return
    setIsContinuing(true)
    try {
      await onContinue()
    } finally {
      setIsContinuing(false)
    }
  }

  return (
    <div
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'rgba(10, 15, 20, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="beta-consent-title"
        className="glass-panel"
        style={{
          width: 'min(760px, 100%)',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '24px',
          background: 'var(--bg-surface)',
          boxShadow: '0 24px 80px rgba(0,0,0,.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <span className="beta-status-badge">PRIVATE BETA</span>
            <h2 id="beta-consent-title" style={{ margin: '12px 0 4px', color: 'var(--text-primary)' }}>
              Thông báo Quyền riêng tư &amp; Điều khoản Thử nghiệm Kín (Private Beta)
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13 }}>
              Phiên bản chính sách: {policyVersion}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="btn btn-secondary">
            <X size={18} />
          </button>
        </div>

        <div style={sectionStyle}>
          <h3>1. Đơn vị vận hành</h3>
          <p>Đơn vị vận hành môi trường beta: <strong>{disclosure.operator}</strong>.</p>
        </div>

        <div style={sectionStyle}>
          <h3>2. Phạm vi dữ liệu Gmail</h3>
          <ul>
            {(disclosure.gmail_data_scope || []).map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>

        <div style={sectionStyle}>
          <h3>3. Human-in-the-Loop &amp; AI Provider thực tế</h3>
          <p>{disclosure.human_in_the_loop}</p>
          <p>
            AI Provider: <strong>{disclosure.ai_provider || 'unavailable'}</strong>
            {disclosure.ai_status === 'disabled'
              ? ' (AI đang tắt; các chức năng email thủ công vẫn hoạt động).'
              : disclosure.ai_status === 'configured_not_health_checked'
              ? ' (đã cấu hình nhưng chưa kiểm chứng hoạt động thật).'
              : disclosure.ai_status === 'development_mock'
              ? ' (Mock chỉ dùng trong development; không phải AI thật).'
              : ' (không xác minh được trạng thái runtime).'}
          </p>
        </div>

        <div style={sectionStyle}>
          <h3>4. Sub-processors &amp; vị trí server</h3>
          <p>Nhà cung cấp dịch vụ xử lý phụ:</p>
          <ul>{(disclosure.subprocessors || []).map((item) => <li key={item}>{item}</li>)}</ul>
          <p>
            Backend: {disclosure.backend_host_region}; PostgreSQL: {disclosure.database_provider}
            {' '}({disclosure.database_region}).
          </p>
        </div>

        <div style={sectionStyle}>
          <h3>5. Thời hạn lưu &amp; quyền xóa dữ liệu</h3>
          <p>
            {disclosure.retention_statement ||
              'Chưa có retention job tự động; việc dọn dữ liệu sau beta cần được vận hành thủ công.'}{' '}
            Bạn có thể xóa dữ liệu bằng nút xóa dữ liệu Private Beta trong Cài đặt tài khoản.
          </p>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 8 }}>
            <strong>Lưu ý về AI:</strong> Đồng ý kết nối Gmail chỉ phục vụ đồng bộ, đọc và gửi thư thủ công; xử lý AI mặc định TẮT và chỉ bật khi bạn Opt-in riêng.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12.5, marginTop: 8 }}>
            <Link to="/privacy" target="_blank" rel="noreferrer">Quyền riêng tư</Link>
            <Link to="/terms" target="_blank" rel="noreferrer">Điều khoản</Link>
            <Link to="/ai-policy" target="_blank" rel="noreferrer">Chính sách AI</Link>
            <Link to="/subprocessors" target="_blank" rel="noreferrer">Bên xử lý</Link>
            <Link to="/data-retention" target="_blank" rel="noreferrer">Lưu trữ &amp; Xóa</Link>
            <Link to="/cookie-policy" target="_blank" rel="noreferrer">Cookie &amp; Lưu trữ</Link>
            <Link to="/security-incident" target="_blank" rel="noreferrer">Xử lý sự cố</Link>
          </div>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            marginTop: 16,
            color: 'var(--text-primary)',
          }}
        >
          <input
            type="checkbox"
            checked={accepted}
            disabled={isSaving}
            onChange={handleAcceptanceChange}
          />
          <span>
            Tôi đã đọc và đồng ý với thông báo quyền riêng tư và điều khoản thử nghiệm kín.
            {isSaving && <span role="status"> Đang lưu xác nhận…</span>}
            {saved && <span role="status"> Đã lưu xác nhận.</span>}
          </span>
        </label>

        {error && (
          <p role="alert" style={{ color: 'var(--danger)', display: 'flex', gap: 8 }}>
            <AlertCircle size={16} /> {error}
          </p>
        )}
        {saved && (
          <p style={{ color: 'var(--success)', display: 'flex', gap: 8 }}>
            <CheckCircle size={16} /> Đồng ý đã được lưu cho phiên bản {policyVersion}.
          </p>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Để sau
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!accepted || !saved || isSaving || isContinuing}
            onClick={handleContinue}
          >
            {isContinuing ? 'Đang chuyển tới Google…' : 'Tiếp tục kết nối Google'}
          </button>
        </div>
      </section>
    </div>
  )
}
