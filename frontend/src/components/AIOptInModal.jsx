import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Bot, CheckCircle2, LockKeyhole, ShieldCheck, X } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function AIOptInModal({ isOpen, onClose, onEnabled }) {
  const { betaStatus, setAiProcessingConsent } = useAuth()
  const [checked, setChecked] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const disclosure = betaStatus?.disclosure || {}
  const provider = disclosure.ai_provider || 'unavailable'
  const aiOptInAvailable = disclosure.ai_opt_in_available === true
  const policyVersion = betaStatus?.ai_policy_version || 'v1.1'

  const handleConfirm = async () => {
    if (!checked || submitting) return
    setSubmitting(true)
    setError('')
    try {
      if (!aiOptInAvailable) {
        throw new Error('AI hiện đang tắt hoặc chưa được xác minh; bạn vẫn có thể quản lý email thủ công.')
      }
      if (betaStatus?.consent_required && !betaStatus?.has_consent) {
        throw new Error('Hãy đọc và chấp nhận thông báo Private Beta trước khi bật AI.')
      }
      await setAiProcessingConsent(true, policyVersion)
      if (onEnabled) onEnabled()
      onClose()
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(
        (typeof detail === 'object' ? detail.message : detail) ||
          'Không thể lưu đồng ý xử lý AI. Vui lòng thử lại.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      role="presentation"
      className="ai-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-optin-title"
        className="ai-modal-dialog glass-panel"
      >
        <div className="ai-modal-head">
          <div>
            <span className="beta-status-badge">AI OPT-IN ĐỘC LẬP · MẶC ĐỊNH TẮT</span>
            <h2 id="ai-optin-title">Cho phép AI phân tích nội dung email?</h2>
            <p>
              Việc kết nối Google OAuth chỉ dùng để đồng bộ, đọc và gửi email cơ bản. Tính năng AI chỉ
              hoạt động khi bạn chủ động bật lựa chọn này.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng hộp thoại"
          >
            <X size={18} />
          </button>
        </div>

        <div className="ai-modal-body">
          <div className="ai-modal-info-box">
            <h3>
              <Bot size={16} /> Phạm vi dữ liệu gửi tới bộ xử lý AI
            </h3>
            <ul>
              <li>
                <strong>Các tác vụ AI:</strong> Tóm tắt nội dung thư, phân loại mức độ ưu tiên, trích
                xuất việc cần làm &amp; deadline, và gợi ý nháp trả lời (Smart Reply / AI Compose).
              </li>
              <li>
                <strong>Dữ liệu sử dụng:</strong> Tiêu đề, người gửi, nội dung văn bản thuần (được cắt
                tối đa 4.000 ký tự khi phân tích) và ngữ cảnh ngắn của luồng thư.
              </li>
              <li>
                <strong>Trạng thái hiện tại:</strong> <code>{provider}</code>
                {disclosure.ai_status === 'disabled'
                  ? ' (AI bị tắt; nội dung email không được gửi tới bộ xử lý AI).'
                  : disclosure.ai_status === 'configured_not_health_checked'
                  ? ' (đã cấu hình nhưng chưa kiểm chứng hoạt động thật).'
                  : disclosure.ai_status === 'development_mock'
                  ? ' (Mock heuristic chỉ để kiểm thử; không phải AI thật).'
                  : ' (không xác minh được trạng thái runtime).'}
              </li>
            </ul>
          </div>

          <div className="ai-modal-info-box ai-modal-info-box--safe">
            <h3>
              <ShieldCheck size={16} /> Cam kết kiểm soát của bạn
            </h3>
            <ul>
              <li>
                <strong>Human-in-the-Loop:</strong> AI chỉ tạo bản nháp gợi ý — không bao giờ tự động
                gửi email thay bạn.
              </li>
              <li>
                <strong>Tắt bất kỳ lúc nào:</strong> Bạn có thể tắt AI trong Cài đặt tài khoản mà{' '}
                <strong>không</strong> làm gián đoạn đồng bộ, đọc hay gửi email thủ công.
              </li>
              <li>
                <strong>Ghi nhận minh bạch:</strong> Hệ thống lưu dấu vết thời gian và phiên bản{' '}
                <code>{policyVersion}</code> trong lịch sử đồng ý.
              </li>
            </ul>
          </div>

          <div className="ai-modal-links">
            <LockKeyhole size={14} />
            <span>Tìm hiểu chi tiết trước khi bật:</span>
            <Link to="/ai-policy" target="_blank" rel="noreferrer">
              Chính sách AI (/ai-policy)
            </Link>
            <span>·</span>
            <Link to="/privacy" target="_blank" rel="noreferrer">
              Quyền riêng tư (/privacy)
            </Link>
            <span>·</span>
            <Link to="/subprocessors" target="_blank" rel="noreferrer">
              Bên xử lý (/subprocessors)
            </Link>
          </div>

          <label className="ai-modal-checkbox">
            <input
              type="checkbox"
              checked={checked}
              disabled={submitting || !aiOptInAvailable}
              onChange={(e) => setChecked(e.target.checked)}
            />
            <span>
              Tôi đã đọc Chính sách xử lý AI ({policyVersion}) và đồng ý cho phép MailPulse AI phân
              tích nội dung email theo phạm vi trên.
            </span>
          </label>

          {error && (
            <div className="alert alert-error" style={{ marginTop: 12 }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="ai-modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Giữ AI đang TẮT
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={!checked || submitting || !aiOptInAvailable}
          >
            <CheckCircle2 size={16} />
            {submitting ? 'Đang kích hoạt…' : 'Tôi hiểu và Bật phân tích AI'}
          </button>
        </div>
      </section>
    </div>
  )
}
