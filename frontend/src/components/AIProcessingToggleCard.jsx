import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Bot, CheckCircle2, Info, ShieldCheck } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import AIOptInModal from './AIOptInModal'

export default function AIProcessingToggleCard() {
  const { aiProcessingEnabled, betaStatus, setAiProcessingConsent } = useAuth()
  const [modalOpen, setModalOpen] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const changedAt = betaStatus?.ai_consent_changed_at
  const policyVersion = betaStatus?.ai_policy_version || 'v1.1'
  const disclosure = betaStatus?.disclosure || {}
  const provider = disclosure.ai_provider || 'unavailable'
  const aiOptInAvailable = disclosure.ai_opt_in_available === true

  const handleToggleClick = async () => {
    if (updating) return
    setFeedback(null)

    if (!aiProcessingEnabled) {
      if (!aiOptInAvailable) {
        setFeedback({
          type: 'error',
          text: 'AI hiện đang tắt hoặc chưa được xác minh; bạn vẫn có thể quản lý email thủ công.',
        })
        return
      }
      setModalOpen(true)
      return
    }

    setUpdating(true)
    try {
      await setAiProcessingConsent(false, policyVersion)
      setFeedback({
        type: 'success',
        text: 'Đã TẮT phân tích AI. Hệ thống vẫn đồng bộ, đọc và gửi email thủ công bình thường.',
      })
    } catch (err) {
      const detail = err.response?.data?.detail
      setFeedback({
        type: 'error',
        text:
          (typeof detail === 'object' ? detail.message : detail) ||
          'Không thể cập nhật quyền xử lý AI. Vui lòng thử lại.',
      })
    } finally {
      setUpdating(false)
    }
  }

  return (
    <>
      <section className="glass-panel ai-toggle-card" aria-labelledby="ai-processing-toggle-title">
        <div className="ai-toggle-card__top">
          <div className="ai-toggle-card__title-wrap">
            <span className="ai-toggle-card__icon">
              <Bot size={20} />
            </span>
            <div>
              <div className="ai-toggle-card__badges">
                <span className="beta-status-badge">QUYỀN XỬ LÝ AI ĐỘC LẬP</span>
                <span
                  className={`ai-state-pill ${
                    aiProcessingEnabled ? 'ai-state-pill--on' : 'ai-state-pill--off'
                  }`}
                >
                  {aiProcessingEnabled ? 'Đang BẬT (Opt-in)' : 'Đang TẮT (Mặc định)'}
                </span>
              </div>
              <h2 id="ai-processing-toggle-title">Cho phép AI phân tích nội dung email</h2>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={aiProcessingEnabled}
            aria-label="Cho phép AI phân tích nội dung email"
            disabled={updating || (!aiProcessingEnabled && !aiOptInAvailable)}
            onClick={handleToggleClick}
            className={`ai-switch-btn ${aiProcessingEnabled ? 'ai-switch-btn--on' : ''}`}
          >
            <span className="ai-switch-btn__thumb" />
            <span className="ai-switch-btn__label">
              {updating ? 'Đang lưu…' : aiProcessingEnabled ? 'Đang BẬT' : 'Đang TẮT'}
            </span>
          </button>
        </div>

        <p className="ai-toggle-card__desc">
          Kết nối Google OAuth chỉ dùng để đồng bộ và đọc/gửi email cơ bản. Khi công tắc này{' '}
          <strong>TẮT</strong>, mọi API tóm tắt, phân loại, trích xuất deadline và Smart Reply đều bị
          chặn cứng ở backend — trong khi đồng bộ Gmail, đọc thư và gửi thư thủ công vẫn chạy bình
          thường.
        </p>

        <div className="ai-toggle-card__meta">
          <span>
            <ShieldCheck size={14} /> AI Provider: <code>{provider}</code>
            {disclosure.ai_status === 'disabled'
              ? ' (đang tắt)'
              : disclosure.ai_status === 'configured_not_health_checked'
              ? ' (chưa kiểm chứng runtime)'
              : disclosure.ai_status === 'development_mock'
              ? ' (Mock development, không phải AI thật)'
              : ''}
          </span>
          <span>
            <Info size={14} /> Chính sách: <code>{policyVersion}</code>
          </span>
          {changedAt && (
            <span>
              Cập nhật gần nhất: {new Date(changedAt).toLocaleString('vi-VN')}
            </span>
          )}
          <Link to="/ai-policy">Xem Chính sách AI</Link>
          <Link to="/privacy">Quyền riêng tư</Link>
        </div>

        {feedback && (
          <div
            className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
            style={{ marginTop: 12, marginBottom: 0 }}
          >
            {feedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{feedback.text}</span>
          </div>
        )}
      </section>

      <AIOptInModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onEnabled={() =>
          setFeedback({
            type: 'success',
            text: 'Đã BẬT phân tích AI theo đồng ý chính sách của bạn.',
          })
        }
      />
    </>
  )
}
