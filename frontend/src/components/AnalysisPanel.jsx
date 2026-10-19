import React, { useState } from 'react'
import { Sparkles, CheckSquare, Clock, RotateCw, AlertCircle, Check, ChevronDown, ChevronUp } from 'lucide-react'
import PriorityBadge from './PriorityBadge'
import CategoryBadge from './CategoryBadge'
import { analysisService } from '../services/analysisService'
import { actionService } from '../services/actionService'

export default function AnalysisPanel({
  messageId,
  analysis,
  onAnalysisUpdated,
}) {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState(null)
  const [showDetails, setShowDetails] = useState(false)

  const handleRunAnalysis = async (force = false) => {
    setIsAnalyzing(true)
    setError(null)
    try {
      const data = await analysisService.analyzeEmail(messageId, force)
      if (onAnalysisUpdated) {
        onAnalysisUpdated(data)
      }
    } catch (err) {
      console.error('Analysis error:', err)
      setError(err.response?.data?.detail || 'Không thể phân tích email.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleToggleActionStatus = async (actionId, currentStatus) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed'
    try {
      await actionService.updateStatus(actionId, nextStatus)
      if (analysis) {
        const updatedActions = analysis.actions.map((a) =>
          a.id === actionId ? { ...a, status: nextStatus } : a
        )
        onAnalysisUpdated({ ...analysis, actions: updatedActions })
      }
    } catch (err) {
      console.error('Failed to update action status:', err)
    }
  }

  const formatDeadlineDate = (dateStr) => {
    if (!dateStr) return null
    try {
      const d = new Date(dateStr)
      return d.toLocaleString('vi-VN', {
        weekday: 'short',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  // State: Not yet analyzed or skipped
  if (!analysis || analysis.analysis_status === 'pending' || analysis.analysis_status === 'failed') {
    return (
      <div
        style={{
          padding: '16px 18px',
          borderRadius: 'var(--radius-sm)',
          border: '1px dashed var(--accent-primary)',
          backgroundColor: 'var(--accent-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Sparkles size={16} color="var(--accent-primary)" />
              <span>Phân tích AI thông minh</span>
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '3px 0 0 0' }}>
              Tạo tóm tắt tự động, phát hiện mức độ ưu tiên, trích xuất việc cần làm và hạn chót.
            </p>
          </div>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => handleRunAnalysis(true)}
            style={{
              padding: '7px 14px',
              fontSize: '12.5px',
              fontWeight: 600,
              borderRadius: 'var(--radius-xs)',
              border: 'none',
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              color: '#ffffff',
              cursor: isAnalyzing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 6px var(--accent-glow)',
              transition: 'all var(--transition-fast)',
            }}
          >
            <RotateCw size={13} className={isAnalyzing ? 'spin-animation' : ''} style={{ animation: isAnalyzing ? 'spin 1s linear infinite' : 'none' }} />
            <span>{isAnalyzing ? 'Đang phân tích...' : 'Phân tích ngay'}</span>
          </button>
        </div>

        {error && (
          <div
            style={{
              fontSize: '12px',
              color: 'var(--danger)',
              backgroundColor: 'var(--danger-subtle)',
              padding: '6px 10px',
              borderRadius: 'var(--radius-xs)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <AlertCircle size={13} />
            <span>{error}</span>
          </div>
        )}
      </div>
    )
  }

  // State: Skipped empty email
  if (analysis.analysis_status === 'skipped') {
    return (
      <div
        style={{
          padding: '12px 16px',
          borderRadius: 'var(--radius-sm)',
          fontSize: '12.5px',
          color: 'var(--text-muted)',
          backgroundColor: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        ℹ️ <em>Email này không cần phân tích (nội dung ngắn hoặc thư tự động).</em>
      </div>
    )
  }

  // State: Completed Analysis
  return (
    <div
      style={{
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-surface-elevated)',
        boxShadow: 'var(--shadow-xs)',
      }}
    >
      {/* Top Header of Intelligence Panel */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Sparkles size={16} color="var(--accent-primary)" />
          <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
            AI Insights
          </span>
          <PriorityBadge level={analysis.priority_level} score={analysis.priority_score} />
          <CategoryBadge category={analysis.primary_category} />
          {analysis.need_reply && (
            <span
              style={{
                fontSize: '10.5px',
                backgroundColor: 'rgba(56, 189, 248, 0.15)',
                color: '#0284c7',
                padding: '2px 7px',
                borderRadius: 'var(--radius-pill)',
                fontWeight: 600,
              }}
            >
              CẦN TRẢ LỜI
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleRunAnalysis(true)}
          disabled={isAnalyzing}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--accent-primary)',
            fontSize: '12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: 0,
            fontWeight: 500,
          }}
        >
          <RotateCw size={12} className={isAnalyzing ? 'spin-animation' : ''} style={{ animation: isAnalyzing ? 'spin 1s linear infinite' : 'none' }} />
          <span>{isAnalyzing ? 'Đang cập nhật...' : 'Cập nhật lại'}</span>
        </button>
      </div>

      {/* Summary Box */}
      {analysis.summary && (
        <div
          style={{
            padding: '12px 14px',
            backgroundColor: 'var(--accent-subtle)',
            borderRadius: 'var(--radius-xs)',
            borderLeft: '3px solid var(--accent-primary)',
          }}
        >
          <div
            style={{
              fontSize: '11px',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--accent-primary)',
              fontWeight: 700,
              marginBottom: '4px',
            }}
          >
            Tóm tắt cốt lõi
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-primary)', margin: 0, lineHeight: '1.6' }}>
            {analysis.summary}
          </p>
        </div>
      )}

      {/* Priority Reason & Action Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        {analysis.priority_reason ? (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text-secondary)' }}>Lý do ưu tiên:</strong> {analysis.priority_reason}
          </div>
        ) : <div />}

        {/* Collapsible Pill Toggle */}
        {((analysis.actions && analysis.actions.length > 0) || (analysis.deadlines && analysis.deadlines.length > 0)) && (
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--border-default)',
              backgroundColor: showDetails ? 'var(--accent-subtle)' : 'var(--bg-surface)',
              color: showDetails ? 'var(--accent-primary)' : 'var(--text-secondary)',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
            }}
          >
            <span>
              {showDetails
                ? 'Thu gọn chi tiết'
                : `Xem việc cần làm & hạn chót (${(analysis.actions?.length || 0) + (analysis.deadlines?.length || 0)})`}
            </span>
            {showDetails ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        )}
      </div>

      {/* Collapsible Grid: Actions & Deadlines */}
      {showDetails && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
          {/* Extracted Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CheckSquare size={13} color="var(--accent-primary)" />
              <span>Việc cần làm ({analysis.actions?.length || 0})</span>
            </div>

            {analysis.actions && analysis.actions.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {analysis.actions.map((act) => (
                  <div
                    key={act.id}
                    onClick={() => handleToggleActionStatus(act.id, act.status)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '9px',
                      padding: '7px 10px',
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: act.status === 'completed' ? 'var(--success-subtle)' : 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      fontSize: '12px',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={act.status === 'completed'}
                      readOnly
                      style={{ cursor: 'pointer', accentColor: 'var(--success)' }}
                    />
                    <span
                      style={{
                        flex: 1,
                        color: act.status === 'completed' ? 'var(--text-dim)' : 'var(--text-primary)',
                        textDecoration: act.status === 'completed' ? 'line-through' : 'none',
                      }}
                    >
                      {act.title}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                Không có việc cần làm được phát hiện.
              </span>
            )}
          </div>

          {/* Extracted Deadlines */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={13} color="var(--warning)" />
              <span>Hạn chót & Thời gian ({analysis.deadlines?.length || 0})</span>
            </div>

            {analysis.deadlines && analysis.deadlines.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {analysis.deadlines.map((dl) => (
                  <div
                    key={dl.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                      padding: '7px 10px',
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: 'var(--danger-subtle)',
                      border: '1px solid var(--border-danger)',
                      fontSize: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, color: 'var(--danger)' }}>
                        {formatDeadlineDate(dl.deadline_at) || dl.raw_deadline_text}
                      </span>
                      <span style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                        {dl.status}
                      </span>
                    </div>
                    {dl.deadline_at && (
                      <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                        Trích dẫn: "{dl.raw_deadline_text}"
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                Không có hạn chót cụ thể.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
