import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  CheckSquare,
  Clock,
  RotateCw,
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  ShieldCheck,
  MessageSquare,
  Send,
} from 'lucide-react'
import { analysisService } from '../services/analysisService'
import { actionService } from '../services/actionService'
import { useAuth } from '../hooks/useAuth'
import AIOptInModal from './AIOptInModal'

export default function AnalysisPanel({
  messageId,
  analysis,
  onAnalysisUpdated,
  onOpenSmartReply,
}) {
  const navigate = useNavigate()
  const { aiProcessingEnabled } = useAuth()
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState(null)
  const [showFullDetails, setShowFullDetails] = useState(false)
  const [toastMsg, setToastMsg] = useState(null)
  const [selectedTone, setSelectedTone] = useState('formal') // 'formal', 'concise', 'exec'
  const [optInModalOpen, setOptInModalOpen] = useState(false)

  const showToast = (msg) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 2500)
  }

  const handleRunAnalysis = async (force = false) => {
    if (!aiProcessingEnabled) {
      setOptInModalOpen(true)
      return
    }
    setIsAnalyzing(true)
    setError(null)
    try {
      const data = await analysisService.analyzeEmail(messageId, force)
      if (onAnalysisUpdated) {
        onAnalysisUpdated(data)
      }
    } catch (err) {
      console.error('Analysis error:', err)
      const detail = err.response?.data?.detail
      if (err.response?.status === 403 && detail?.code === 'AI_OPT_IN_REQUIRED') {
        setOptInModalOpen(true)
      }
      setError(
        (typeof detail === 'object' ? detail.message : detail) || 'Không thể phân tích email.'
      )
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleToggleActionStatus = async (actionId, currentStatus) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed'
    try {
      await actionService.updateStatus(actionId, nextStatus)
      if (analysis) {
        const updatedActions = (analysis.actions || []).map((a) =>
          a.id === actionId ? { ...a, status: nextStatus } : a
        )
        onAnalysisUpdated({ ...analysis, actions: updatedActions })
      }
    } catch (err) {
      console.error('Failed to update action status:', err)
    }
  }

  // AI processing is explicitly disabled (default OFF until user opts in)
  if (!aiProcessingEnabled) {
    return (
      <>
        <div className="ai-callout-panel ai-callout-panel--pending">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <ShieldCheck size={17} color="var(--accent)" style={{ marginTop: 2, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Phân tích AI đang TẮT (mặc định)
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 2 }}>
                  Nội dung email này chưa được gửi sang bộ xử lý AI. Bạn vẫn có thể đọc, đồng bộ và trả lời thủ công bình thường.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOptInModalOpen(true)}
              className="ai-callout-action-btn"
            >
              <Sparkles size={12} />
              <span>Bật phân tích AI</span>
            </button>
          </div>
        </div>
        <AIOptInModal
          isOpen={optInModalOpen}
          onClose={() => setOptInModalOpen(false)}
        />
      </>
    )
  }

  // Not yet analyzed or loading state
  if (!analysis || analysis.analysis_status === 'pending' || analysis.analysis_status === 'failed') {
    return (
      <>
        <div className="ai-callout-panel ai-callout-panel--pending">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={15} color="var(--accent)" />
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Trợ lý AI MailPulse (Chưa phân tích)
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleRunAnalysis(true)}
              disabled={isAnalyzing}
              className="ai-callout-action-btn"
            >
              <RotateCw size={12} style={{ animation: isAnalyzing ? 'spin 1s linear infinite' : 'none' }} />
              <span>{isAnalyzing ? 'Đang phân tích...' : 'Phân tích ngay'}</span>
            </button>
          </div>

          {error && (
            <div style={{ fontSize: '11.5px', color: 'var(--danger-text)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <AlertCircle size={12} /> {error}
            </div>
          )}
        </div>
        <AIOptInModal
          isOpen={optInModalOpen}
          onClose={() => setOptInModalOpen(false)}
        />
      </>
    )
  }

  // Completed AI Insights Callout
  const actionsList = analysis.actions || []
  const deadlinesList = analysis.deadlines || []

  return (
    <div className="ai-callout-panel">
      {/* Mini notification toast */}
      {toastMsg && (
        <div className="ai-callout-mini-toast">
          <Check size={12} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ─── DÒNG 1: TIÊU ĐỀ & NÚT HÀNH ĐỘNG NHANH ─────────────────────────── */}
      <div className="ai-callout-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
          <span className="ai-callout-title">Tóm tắt cốt lõi từ MailPulse AI</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => navigate('/actions')}
            className="ai-callout-btn"
            title="Mở danh sách việc cần làm đã trích xuất"
          >
            <CheckSquare size={12} />
            <span>Việc cần làm ({actionsList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/deadlines')}
            className="ai-callout-btn"
            title="Mở danh sách hạn chót đã trích xuất"
          >
            <Clock size={12} />
            <span>Deadline ({deadlinesList.length})</span>
          </button>

          {/* Re-run button */}
          <button
            type="button"
            onClick={() => handleRunAnalysis(true)}
            disabled={isAnalyzing}
            title="Phân tích lại email này"
            className="ai-callout-refresh-btn"
          >
            <RotateCw size={12} style={{ animation: isAnalyzing ? 'spin 1s linear infinite' : 'none' }} />
          </button>
        </div>
      </div>

      {/* ─── DÒNG 2: TÓM TẮT 1 CÂU TỪ AI ────────────────────────────────────── */}
      <div className="ai-callout-body">
        {analysis.summary || 'Không có tóm tắt chi tiết.'}
      </div>

      {/* ─── DÒNG 3: BADGES & AI SMART REPLY WITH PERSONA TONES ─────────────── */}
      <div className="ai-callout-bottom-row">
        {/* Semantic Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {analysis.primary_category && (
            <span className="office-badge office-badge-task" style={{ fontSize: '10.5px' }}>
              {analysis.primary_category.replace('_', ' ')}
            </span>
          )}

          {analysis.priority_level && analysis.priority_level !== 'LOW' && (
            <span
              className={`office-badge ${
                analysis.priority_level === 'CRITICAL' ? 'office-badge-deadline' : 'office-badge-approval'
              }`}
              style={{ fontSize: '10.5px' }}
            >
              Ưu tiên: {analysis.priority_level}
            </span>
          )}

          {analysis.need_reply && (
            <span className="office-badge office-badge-reply" style={{ fontSize: '10.5px' }}>
              Cần phản hồi
            </span>
          )}

          {deadlinesList.length > 0 && (
            <span className="office-badge office-badge-deadline" style={{ fontSize: '10.5px' }}>
              <Clock size={10} /> {deadlinesList.length} hạn chót
            </span>
          )}
        </div>

        {/* AI Smart Reply with Persona Tone Selection */}
        {onOpenSmartReply && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Giọng điệu:
            </span>
            <div className="persona-tone-chips">
              <button
                type="button"
                onClick={() => {
                  setSelectedTone('formal')
                  onOpenSmartReply('', 'formal')
                }}
                className={`persona-tone-chip ${selectedTone === 'formal' ? 'persona-tone-chip--active' : ''}`}
              >
                Trang trọng
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTone('concise')
                  onOpenSmartReply('', 'concise')
                }}
                className={`persona-tone-chip ${selectedTone === 'concise' ? 'persona-tone-chip--active' : ''}`}
              >
                Ngắn gọn
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTone('exec')
                  onOpenSmartReply('', 'exec')
                }}
                className={`persona-tone-chip ${selectedTone === 'exec' ? 'persona-tone-chip--active' : ''}`}
              >
                Điều hành
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenSmartReply('', selectedTone)}
              className="ai-callout-action-btn"
            >
              <Sparkles size={12} />
              <span>AI Smart Reply</span>
            </button>
          </div>
        )}
      </div>

      {/* ─── EXPANDABLE ACTION ITEMS & DEADLINES DRAWER ─────────────────────── */}
      {(actionsList.length > 0 || deadlinesList.length > 0) && (
        <div style={{ marginTop: '4px' }}>
          <button
            type="button"
            onClick={() => setShowFullDetails(!showFullDetails)}
            className="ai-callout-toggle-drawer"
          >
            <span>{showFullDetails ? 'Thu gọn chi tiết' : `Xem chi tiết (${actionsList.length} việc • ${deadlinesList.length} deadline)`}</span>
            {showFullDetails ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>

          {showFullDetails && (
            <div className="ai-callout-drawer-content">
              {actionsList.map((act) => (
                <div key={act.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                    <button
                      type="button"
                      onClick={() => handleToggleActionStatus(act.id, act.status)}
                      className="ai-callout-checkbox"
                    >
                      {act.status === 'completed' && <Check size={10} color="#fff" />}
                    </button>
                    <span style={{ textDecoration: act.status === 'completed' ? 'line-through' : 'none', color: act.status === 'completed' ? 'var(--text-faint)' : 'var(--text-primary)' }}>
                      {act.title}
                    </span>
                  </div>
                  {act.assignee && <span className="office-badge office-badge-neutral" style={{ fontSize: '9.5px' }}>{act.assignee}</span>}
                </div>
              ))}

              {deadlinesList.map((dl) => (
                <div key={dl.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--danger-text)', fontWeight: 500 }}>
                  <Clock size={12} />
                  <span>Hạn chót: {dl.raw_deadline_text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── STYLES ────────────────────────────────────────────────────────── */}
      <style>{`
        .ai-callout-panel {
          background-color: var(--accent-soft);
          border-left: 3px solid var(--accent);
          border-radius: 0 var(--radius-card) var(--radius-card) 0;
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          transition: all 0.15s ease;
          position: relative;
        }

        .ai-callout-panel--pending {
          background-color: var(--bg-muted);
          border-left: 3px solid var(--border-strong);
        }

        .ai-callout-mini-toast {
          position: absolute;
          top: -10px;
          right: 16px;
          background: var(--text-primary);
          color: #ffffff;
          padding: 3px 10px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 5px;
          box-shadow: 0 4px 12px rgba(9, 9, 11, 0.15);
          animation: fadeIn 0.15s ease;
          z-index: 10;
        }

        .ai-callout-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .ai-callout-title {
          font-family: var(--font-display);
          font-size: 12.5px;
          font-weight: 700;
          color: var(--accent);
          letter-spacing: -0.01em;
        }

        .ai-callout-btn {
          font-size: 11.5px;
          font-weight: 600;
          padding: 4px 10px;
          border-radius: var(--radius-badge);
          border: 1px solid var(--border-hairline);
          background: var(--bg-surface);
          color: var(--text-primary);
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          transition: all 0.12s ease;
        }
        .ai-callout-btn:hover {
          background: var(--accent);
          border-color: var(--accent);
          color: #ffffff;
        }

        .ai-callout-refresh-btn {
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 3px;
          border-radius: 4px;
          display: flex;
          align-items: center;
        }
        .ai-callout-refresh-btn:hover {
          color: var(--accent);
        }

        .ai-callout-body {
          font-size: 13px;
          color: var(--text-primary);
          line-height: 1.5;
        }

        .ai-callout-bottom-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          padding-top: 4px;
          border-top: 1px solid rgba(29, 78, 216, 0.1);
        }

        .persona-tone-chips {
          display: inline-flex;
          gap: 4px;
        }

        .persona-tone-chip {
          font-size: 11px;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: var(--radius-badge);
          border: 1px solid var(--border-hairline);
          background: var(--bg-surface);
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.12s ease;
        }
        .persona-tone-chip:hover {
          color: var(--text-primary);
          border-color: var(--border-strong);
        }
        .persona-tone-chip--active {
          background: var(--accent);
          color: #ffffff !important;
          border-color: var(--accent);
        }

        .ai-callout-action-btn {
          padding: 5px 12px;
          border-radius: var(--radius-badge);
          border: none;
          background-color: var(--accent);
          color: #ffffff;
          font-size: 11.5px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          box-shadow: 0 1px 3px rgba(29, 78, 216, 0.25);
          transition: all 0.12s ease;
        }
        .ai-callout-action-btn:hover {
          background-color: var(--accent-hover);
          transform: translateY(-0.5px);
        }

        .ai-callout-toggle-drawer {
          background: none;
          border: none;
          color: var(--accent);
          font-size: 11.5px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 0;
        }

        .ai-callout-drawer-content {
          margin-top: 6px;
          padding-top: 6px;
          border-top: 1px dashed rgba(29, 78, 216, 0.2);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .ai-callout-checkbox {
          width: 14px;
          height: 14px;
          border-radius: 3px;
          border: 1.5px solid var(--border-strong);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
          flex-shrink: 0;
        }
      `}</style>
    </div>
  )
}
