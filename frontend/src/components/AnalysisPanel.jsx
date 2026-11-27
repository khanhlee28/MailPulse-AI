import React, { useState } from 'react'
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
  ArrowRight,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react'
import { analysisService } from '../services/analysisService'
import { actionService } from '../services/actionService'

export default function AnalysisPanel({
  messageId,
  analysis,
  onAnalysisUpdated,
  onOpenSmartReply,
}) {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState(null)
  const [showFullDetails, setShowFullDetails] = useState(false)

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

  // Not yet analyzed or loading state
  if (!analysis || analysis.analysis_status === 'pending' || analysis.analysis_status === 'failed') {
    return (
      <div className="ai-callout-panel ai-callout-panel--pending">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <Sparkles size={14} color="var(--accent-primary)" />
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
              Trợ lý AI MailPulse (Chưa phân tích)
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleRunAnalysis(true)}
            disabled={isAnalyzing}
            className="ai-callout-action-btn"
          >
            <RotateCw size={11} style={{ animation: isAnalyzing ? 'spin 1s linear infinite' : 'none' }} />
            <span>{isAnalyzing ? 'Đang phân tích...' : 'Phân tích ngay'}</span>
          </button>
        </div>

        {error && (
          <div style={{ fontSize: '11px', color: 'var(--danger)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <AlertCircle size={11} /> {error}
          </div>
        )}
      </div>
    )
  }

  // Completed AI Insights Callout
  const actionsList = analysis.actions || []
  const deadlinesList = analysis.deadlines || []

  return (
    <div className="ai-callout-panel">
      {/* ─── DÒNG 1: TÓM TẮT 1 CÂU TỪ AI ────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '7px', flex: 1, minWidth: 0 }}>
          <Sparkles size={15} color="var(--accent-primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', lineHeight: 1.45 }}>
            <strong style={{ color: 'var(--accent-primary)', marginRight: '4px' }}>Tóm tắt AI:</strong>
            {analysis.summary || 'Không có tóm tắt chi tiết.'}
          </div>
        </div>

        {/* Nút re-run mỏng */}
        <button
          type="button"
          onClick={() => handleRunAnalysis(true)}
          disabled={isAnalyzing}
          title="Phân tích lại email này"
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-dim)',
            cursor: 'pointer',
            padding: '2px',
            flexShrink: 0,
          }}
        >
          <RotateCw size={12} style={{ animation: isAnalyzing ? 'spin 1s linear infinite' : 'none' }} />
        </button>
      </div>

      {/* ─── DÒNG 2: BADGE ĐỘ ƯU TIÊN + CÁC NÚT THAO TÁC NHANH ─────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
        {/* Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {analysis.primary_category && (
            <span className="office-badge office-badge-task" style={{ fontSize: '10px' }}>
              {analysis.primary_category.replace('_', ' ')}
            </span>
          )}

          {analysis.priority_level && analysis.priority_level !== 'LOW' && (
            <span className={`office-badge ${analysis.priority_level === 'CRITICAL' ? 'office-badge-deadline' : 'office-badge-approval'}`} style={{ fontSize: '10px' }}>
              Ưu tiên: {analysis.priority_level}
            </span>
          )}

          {analysis.need_reply && (
            <span className="office-badge office-badge-reply" style={{ fontSize: '10px' }}>
              Cần phản hồi
            </span>
          )}

          {deadlinesList.length > 0 && (
            <span className="office-badge office-badge-deadline" style={{ fontSize: '10px' }}>
              <Clock size={10} /> {deadlinesList.length} hạn chót
            </span>
          )}
        </div>

        {/* 2 Quick Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {(actionsList.length > 0 || deadlinesList.length > 0) && (
            <button
              type="button"
              onClick={() => setShowFullDetails(!showFullDetails)}
              className="ai-callout-secondary-btn"
            >
              <span>{showFullDetails ? 'Thu gọn' : `Chi tiết việc (${actionsList.length})`}</span>
              {showFullDetails ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
            </button>
          )}

          {onOpenSmartReply && (
            <button
              type="button"
              onClick={onOpenSmartReply}
              className="ai-callout-action-btn"
            >
              <Sparkles size={11} />
              <span>AI Smart Reply</span>
            </button>
          )}
        </div>
      </div>

      {/* ─── EXPANDABLE ACTION ITEMS & DEADLINES DRAWER ─────────────────────── */}
      {showFullDetails && (actionsList.length > 0 || deadlinesList.length > 0) && (
        <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(79, 70, 229, 0.15)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {actionsList.map((act) => (
            <div key={act.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                <button
                  type="button"
                  onClick={() => handleToggleActionStatus(act.id, act.status)}
                  style={{
                    width: '14px',
                    height: '14px',
                    borderRadius: '3px',
                    border: '1.5px solid var(--border-strong)',
                    background: act.status === 'completed' ? 'var(--success)' : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    padding: 0,
                    flexShrink: 0,
                  }}
                >
                  {act.status === 'completed' && <Check size={9} color="#fff" />}
                </button>
                <span style={{ textDecoration: act.status === 'completed' ? 'line-through' : 'none', color: act.status === 'completed' ? 'var(--text-dim)' : 'var(--text-primary)' }}>
                  {act.title}
                </span>
              </div>
              {act.assignee && <span className="office-badge office-badge-neutral" style={{ fontSize: '9px' }}>{act.assignee}</span>}
            </div>
          ))}

          {deadlinesList.map((dl) => (
            <div key={dl.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: 'var(--badge-deadline-text)' }}>
              <Clock size={11} />
              <span>{dl.raw_deadline_text}</span>
            </div>
          ))}
        </div>
      )}

      {/* ─── STYLES ────────────────────────────────────────────────────────── */}
      <style>{`
        .ai-callout-panel {
          background-color: var(--accent-subtle);
          border-left: 3px solid var(--accent-primary);
          border-radius: 6px;
          padding: 9px 12px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          transition: all 0.15s ease;
        }

        .ai-callout-panel--pending {
          background-color: var(--bg-surface-subtle);
          border-left: 3px solid var(--border-default);
        }

        .ai-callout-action-btn {
          padding: 4px 10px;
          border-radius: 6px;
          border: none;
          background-color: var(--accent-primary);
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          transition: background 0.12s ease;
        }
        .ai-callout-action-btn:hover {
          background-color: var(--accent-hover);
        }

        .ai-callout-secondary-btn {
          padding: 3px 8px;
          border-radius: 6px;
          border: 1px solid rgba(79, 70, 229, 0.25);
          background-color: transparent;
          color: var(--accent-primary);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
        .ai-callout-secondary-btn:hover {
          background-color: rgba(79, 70, 229, 0.08);
        }
      `}</style>
    </div>
  )
}
