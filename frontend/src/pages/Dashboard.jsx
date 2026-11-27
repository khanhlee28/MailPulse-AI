import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  Mail,
  CheckSquare,
  Clock,
  ArrowRight,
  RotateCw,
  Inbox,
  PenLine,
  Activity,
  Calendar,
  CreditCard,
  CheckCircle2,
  MessageSquare,
  ChevronRight,
  ShieldCheck,
  ArrowUpRight,
  Cpu,
  Layers,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { analysisService } from '../services/analysisService'
import { emailService } from '../services/emailService'
import { syncService } from '../services/syncService'
import { connectedAccountService } from '../services/connectedAccountService'
import { actionService } from '../services/actionService'
import { deadlineService } from '../services/deadlineService'

// Animated counter hook
function useCounter(target, duration = 500) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!target) {
      setCount(0)
      return
    }
    let start = 0
    const step = target / (duration / 16)
    const timer = setInterval(() => {
      start += step
      if (start >= target) {
        setCount(target)
        clearInterval(timer)
      } else {
        setCount(Math.floor(start))
      }
    }, 16)
    return () => clearInterval(timer)
  }, [target, duration])
  return count
}

// ─── COMPACT HORIZONTAL STAT CARD (Tối ưu chiều cao màn hình laptop) ─────────
function CompactStatCard({ icon: Icon, label, value, subtitle, badgeClass, onClick }) {
  const animated = useCounter(typeof value === 'number' ? value : 0)

  return (
    <div
      onClick={onClick}
      className="dashboard-stat-card"
      onMouseEnter={(e) => {
        if (!onClick) return
        e.currentTarget.style.transform = 'translateY(-1.5px)'
        e.currentTarget.style.borderColor = 'var(--accent-primary)'
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)'
      }}
      onMouseLeave={(e) => {
        if (!onClick) return
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.borderColor = 'var(--border-default)'
        e.currentTarget.style.boxShadow = 'var(--shadow-xs)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
        <span className={`office-badge ${badgeClass}`} style={{ padding: '5px', borderRadius: '7px', flexShrink: 0 }}>
          <Icon size={14} strokeWidth={2.2} />
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {label}
          </div>
          <div className="hide-on-mobile" style={{ fontSize: '10.5px', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {subtitle}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
        <span style={{ fontSize: '19px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          {typeof value === 'number' ? animated : value}
        </span>
        <ArrowUpRight size={12} color="var(--text-dim)" style={{ opacity: 0.6 }} />
      </div>
    </div>
  )
}

// ─── MAIN DASHBOARD (LAPTOP ZERO-SCROLL WORKSPACE) ───────────────────────────
export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [summary, setSummary] = useState(null)
  const [recentEmails, setRecentEmails] = useState([])
  const [actions, setActions] = useState([])
  const [deadlines, setDeadlines] = useState([])
  const [accounts, setAccounts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)
  const [notification, setNotification] = useState(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [activeTaskTab, setActiveTaskTab] = useState('actions') // 'actions' | 'deadlines'
  const [completingIds, setCompletingIds] = useState(new Set())

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(t)
  }, [])

  const loadAll = useCallback(async () => {
    setIsLoading(true)
    try {
      const [s, e, a, acts, dls] = await Promise.allSettled([
        analysisService.getDashboardSummary(),
        emailService.getEmails({ page: 1, page_size: 10 }),
        connectedAccountService.getAccounts(),
        actionService.getActions({ status: 'pending', limit: 8 }),
        deadlineService.getDeadlines({ status: 'upcoming', limit: 8 }),
      ])
      if (s.status === 'fulfilled') setSummary(s.value)
      if (e.status === 'fulfilled') setRecentEmails(e.value?.items || [])
      if (a.status === 'fulfilled') setAccounts(a.value || [])
      if (acts.status === 'fulfilled') setActions(acts.value || [])
      if (dls.status === 'fulfilled') setDeadlines(dls.value || [])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const showNotif = (type, message) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 3500)
  }

  const handleSyncNow = async () => {
    const active = accounts.filter((a) => a.connection_status === 'connected' && a.sync_enabled)
    if (!active.length) {
      showNotif('warning', 'Chưa có tài khoản email kết nối. Hãy thêm tài khoản trong Cài đặt.')
      return
    }
    setIsSyncing(true)
    try {
      let total = 0
      for (const acc of active) {
        try {
          const r = await syncService.incrementalSync(acc.id)
          total += r.synced_messages || 0
        } catch {
          const r = await syncService.initialSync(acc.id)
          total += r.synced_messages || 0
        }
      }
      showNotif('success', `Đồng bộ thành công! Đã cập nhật ${total} thư mới.`)
      await loadAll()
    } catch {
      showNotif('danger', 'Đồng bộ thất bại. Kiểm tra lại kết nối mạng hoặc tài khoản.')
    } finally {
      setIsSyncing(false)
    }
  }

  // Toggle Action Completion directly on Dashboard
  const handleToggleAction = async (actionId) => {
    setCompletingIds((prev) => new Set(prev).add(`action-${actionId}`))
    try {
      await actionService.updateStatus(actionId, 'completed')
      setActions((prev) => prev.filter((a) => a.id !== actionId))
      showNotif('success', 'Đã đánh dấu hoàn thành việc cần làm!')
      setSummary((prev) => prev ? { ...prev, pending_actions: Math.max(0, (prev.pending_actions || 1) - 1) } : prev)
    } catch {
      showNotif('danger', 'Không thể cập nhật trạng thái việc cần làm.')
    } finally {
      setCompletingIds((prev) => {
        const next = new Set(prev)
        next.delete(`action-${actionId}`)
        return next
      })
    }
  }

  // Toggle Deadline Completion directly on Dashboard
  const handleToggleDeadline = async (deadlineId) => {
    setCompletingIds((prev) => new Set(prev).add(`dl-${deadlineId}`))
    try {
      await deadlineService.updateStatus(deadlineId, 'completed')
      setDeadlines((prev) => prev.filter((d) => d.id !== deadlineId))
      showNotif('success', 'Đã đánh dấu hoàn thành hạn chót!')
      setSummary((prev) => prev ? { ...prev, upcoming_deadlines: Math.max(0, (prev.upcoming_deadlines || 1) - 1) } : prev)
    } catch {
      showNotif('danger', 'Không thể cập nhật trạng thái hạn chót.')
    } finally {
      setCompletingIds((prev) => {
        const next = new Set(prev)
        next.delete(`dl-${deadlineId}`)
        return next
      })
    }
  }

  const h = currentTime.getHours()
  const greeting = h < 12 ? 'Chào buổi sáng' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'
  const dateStr = currentTime.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  const breakdown = summary?.category_breakdown || {}
  const needReplyCount = summary?.need_reply_count ?? breakdown['NEED_REPLY'] ?? 0
  const approvalCount = breakdown['APPROVAL'] ?? 0
  const upcomingDeadlinesCount = summary?.upcoming_deadlines ?? 0
  const pendingActionsCount = summary?.pending_actions ?? 0

  // Filter urgent / priority emails for the right-hand column
  const urgentEmails = recentEmails.filter((email) => {
    const cat = email.primary_category
    return cat === 'NEED_REPLY' || cat === 'APPROVAL' || cat === 'DEADLINE' || cat === 'IMPORTANT' || !email.is_read
  }).slice(0, 5)

  const quickCategories = [
    { key: 'DEADLINE', label: 'Hạn chót', count: breakdown['DEADLINE'] || 0, badge: 'office-badge-deadline' },
    { key: 'APPROVAL', label: 'Cần duyệt', count: breakdown['APPROVAL'] || 0, badge: 'office-badge-approval' },
    { key: 'TASK', label: 'Công việc', count: breakdown['TASK'] || 0, badge: 'office-badge-task' },
    { key: 'NEED_REPLY', label: 'Cần phản hồi', count: needReplyCount, badge: 'office-badge-reply' },
    { key: 'MEETING', label: 'Lịch họp', count: breakdown['MEETING'] || 0, badge: 'office-badge-meeting' },
    { key: 'NOTIFICATION', label: 'Biên lai', count: breakdown['NOTIFICATION'] || 0, badge: 'office-badge-neutral' },
  ]

  return (
    <div className="dashboard-container">

      {/* ─── NOTIFICATION TOAST ────────────────────────────────────────────── */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: '70px',
          right: '24px',
          zIndex: 1000,
          padding: '8px 14px',
          borderRadius: '8px',
          fontSize: '12.5px',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          gap: '7px',
          backgroundColor: notification.type === 'success' ? 'var(--success-bg)' : notification.type === 'danger' ? 'var(--danger-bg)' : 'var(--warning-bg)',
          color: notification.type === 'success' ? 'var(--success)' : notification.type === 'danger' ? 'var(--danger)' : 'var(--warning)',
          border: `1px solid ${notification.type === 'success' ? 'var(--success-border)' : notification.type === 'danger' ? 'var(--danger-border)' : 'var(--warning-border)'}`,
          boxShadow: 'var(--shadow-md)',
          animation: 'fadeIn 0.15s ease',
        }}>
          <Activity size={13} />
          {notification.message}
        </div>
      )}

      {/* ─── 1. COMPACT OFFICE HEADER BAR ──────────────────────────────────── */}
      <div className="dashboard-header-bar">
        {/* Left: Greeting + status text */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
          <h1 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, whiteSpace: 'nowrap' }}>
            {greeting}, {(user?.full_name || 'Khánh').split(' ').pop()} 👋
          </h1>
          <span className="hide-on-mobile" style={{ color: 'var(--border-strong)', fontSize: '11px' }}>•</span>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
            <span className="hide-on-mobile" style={{ textTransform: 'capitalize', color: 'var(--text-muted)' }}>{dateStr}:</span>
            <span>
              <strong>{pendingActionsCount + upcomingDeadlinesCount}</strong> việc cần xử lý
            </span>
            <span style={{ color: 'var(--border-strong)' }}>•</span>
            <span>
              <strong>{approvalCount}</strong> thư chờ duyệt
            </span>
          </div>
        </div>

        {/* Right: AI Engine Status pill & Action buttons */}
        <div className="dashboard-header-actions">
          {/* Subtle Local AI pill */}
          <div
            title="Động cơ AI cục bộ: Không gửi dữ liệu email ra Internet"
            style={{
              padding: '3px 8px',
              borderRadius: '6px',
              backgroundColor: 'var(--badge-reply-bg)',
              border: '1px solid var(--badge-reply-border)',
              color: 'var(--badge-reply-text)',
              fontSize: '11px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <Cpu size={12} />
            <span>Ollama AI (Local)</span>
          </div>

          <button
            onClick={handleSyncNow}
            disabled={isSyncing}
            style={{
              padding: '5px 11px',
              borderRadius: '7px',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: isSyncing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (!isSyncing) e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
            }}
            onMouseLeave={(e) => {
              if (!isSyncing) e.currentTarget.style.backgroundColor = 'var(--bg-surface)'
            }}
          >
            <RotateCw size={12} style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
            {isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ'}
          </button>

          <button
            onClick={() => navigate('/compose')}
            style={{
              padding: '5px 12px',
              borderRadius: '7px',
              border: 'none',
              backgroundColor: 'var(--accent-primary)',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              boxShadow: '0 1px 2px rgba(79, 70, 229, 0.2)',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--accent-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--accent-primary)')}
          >
            <PenLine size={12} />
            Soạn thư
          </button>
        </div>
      </div>

      {/* ─── 2. 4 THẺ CHỈ SỐ HÀNG NGANG (Responsive Grid) ──────────────────── */}
      <div className="dashboard-stats-grid">
        <CompactStatCard
          icon={MessageSquare}
          label="Cần phản hồi"
          value={needReplyCount}
          subtitle="Email đợi trả lời"
          badgeClass="office-badge-reply"
          onClick={() => navigate('/inbox?category=NEED_REPLY')}
        />
        <CompactStatCard
          icon={ShieldCheck}
          label="Cần phê duyệt"
          value={approvalCount}
          subtitle="Chờ ký duyệt"
          badgeClass="office-badge-approval"
          onClick={() => navigate('/inbox?category=APPROVAL')}
        />
        <CompactStatCard
          icon={Clock}
          label="Deadline hôm nay"
          value={upcomingDeadlinesCount}
          subtitle="Hạn trong 7 ngày"
          badgeClass="office-badge-deadline"
          onClick={() => navigate('/deadlines')}
        />
        <CompactStatCard
          icon={CheckSquare}
          label="Việc cần làm"
          value={pendingActionsCount}
          subtitle="Hành động AI trích xuất"
          badgeClass="office-badge-task"
          onClick={() => navigate('/actions')}
        />
      </div>

      {/* ─── 3. WORKSPACE 2 CỘT CHÍNH (Responsive Workspace) ───────────────── */}
      <div className="dashboard-workspace-grid">

        {/* CỘT TRÁI: Danh sách Deadline & Việc cần làm gấp (Có scroll nội bộ) */}
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '10px',
          border: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-xs)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minHeight: 0,
        }}>
          {/* Header tab */}
          <div style={{
            padding: '8px 14px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface)',
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                onClick={() => setActiveTaskTab('actions')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: activeTaskTab === 'actions' ? 'var(--accent-subtle)' : 'transparent',
                  color: activeTaskTab === 'actions' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  transition: 'all 0.12s ease',
                }}
              >
                <CheckSquare size={13} />
                Việc cần làm ({actions.length})
              </button>

              <button
                onClick={() => setActiveTaskTab('deadlines')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: activeTaskTab === 'deadlines' ? 'var(--accent-subtle)' : 'transparent',
                  color: activeTaskTab === 'deadlines' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  transition: 'all 0.12s ease',
                }}
              >
                <Clock size={13} />
                Hạn chót sắp tới ({deadlines.length})
              </button>
            </div>

            <button
              onClick={() => navigate(activeTaskTab === 'actions' ? '/actions' : '/deadlines')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '11.5px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-primary)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              Xem tất cả <ChevronRight size={12} />
            </button>
          </div>

          {/* List items có scroll nội bộ riêng */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            {isLoading ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', margin: 'auto' }}>
                <RotateCw size={16} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 6px', display: 'block' }} />
                Đang tải dữ liệu công việc...
              </div>
            ) : activeTaskTab === 'actions' ? (
              actions.length === 0 ? (
                <div style={{ padding: '30px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px', margin: 'auto' }}>
                  <CheckCircle2 size={28} color="var(--success)" style={{ margin: '0 auto 8px', display: 'block', opacity: 0.8 }} />
                  <strong>Không còn việc tồn đọng!</strong>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '2px' }}>
                    Tất cả hành động trích xuất từ email đã được hoàn tất.
                  </div>
                </div>
              ) : (
                actions.map((act) => {
                  const isBusy = completingIds.has(`action-${act.id}`)
                  return (
                    <div
                      key={act.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        padding: '9px 14px',
                        borderBottom: '1px solid var(--border-subtle)',
                        transition: 'background 0.1s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <button
                        onClick={() => handleToggleAction(act.id)}
                        disabled={isBusy}
                        title="Đánh dấu hoàn thành"
                        style={{
                          marginTop: '2px',
                          width: '16px',
                          height: '16px',
                          borderRadius: '4px',
                          border: '1.5px solid var(--border-strong)',
                          backgroundColor: 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                          padding: 0,
                          transition: 'all 0.12s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'var(--success)'
                          e.currentTarget.style.backgroundColor = 'var(--success-bg)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-strong)'
                          e.currentTarget.style.backgroundColor = 'transparent'
                        }}
                      >
                        {isBusy && <RotateCw size={9} style={{ animation: 'spin 0.8s linear infinite' }} />}
                      </button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                          {act.title}
                        </div>
                        {act.email_subject && (
                          <div
                            onClick={() => navigate(`/inbox?selected=${act.email_message_id}`)}
                            style={{
                              fontSize: '11px',
                              color: 'var(--accent-primary)',
                              marginTop: '2px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontWeight: 500,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              maxWidth: '100%',
                            }}
                          >
                            <Mail size={10} /> {act.email_subject}
                          </div>
                        )}
                      </div>

                      {act.assignee && (
                        <span className="office-badge office-badge-neutral" style={{ fontSize: '10px' }}>
                          {act.assignee}
                        </span>
                      )}
                    </div>
                  )
                })
              )
            ) : (
              deadlines.length === 0 ? (
                <div style={{ padding: '30px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px', margin: 'auto' }}>
                  <Clock size={28} color="var(--info)" style={{ margin: '0 auto 8px', display: 'block', opacity: 0.8 }} />
                  <strong>Không có hạn chót nào trong tuần.</strong>
                </div>
              ) : (
                deadlines.map((dl) => {
                  const isBusy = completingIds.has(`dl-${dl.id}`)
                  return (
                    <div
                      key={dl.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        padding: '9px 14px',
                        borderBottom: '1px solid var(--border-subtle)',
                        transition: 'background 0.1s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <button
                        onClick={() => handleToggleDeadline(dl.id)}
                        disabled={isBusy}
                        title="Đánh dấu hoàn thành deadline"
                        style={{
                          marginTop: '2px',
                          width: '16px',
                          height: '16px',
                          borderRadius: '4px',
                          border: '1.5px solid var(--border-strong)',
                          backgroundColor: 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                          padding: 0,
                          transition: 'all 0.12s ease',
                        }}
                      >
                        {isBusy && <RotateCw size={9} style={{ animation: 'spin 0.8s linear infinite' }} />}
                      </button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                          {dl.raw_deadline_text}
                        </div>
                        {dl.email_subject && (
                          <div
                            onClick={() => navigate(`/inbox?selected=${dl.email_message_id}`)}
                            style={{
                              fontSize: '11px',
                              color: 'var(--accent-primary)',
                              marginTop: '2px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontWeight: 500,
                            }}
                          >
                            <Mail size={10} /> {dl.email_subject}
                          </div>
                        )}
                      </div>

                      <span className="office-badge office-badge-deadline" style={{ fontSize: '10px' }}>
                        Sắp đến hạn
                      </span>
                    </div>
                  )
                })
              )
            )}
          </div>
        </div>

        {/* CỘT PHẢI: Email cần xử lý ngay + Hàng Tag AI thu nhỏ */}
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '10px',
          border: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-xs)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minHeight: 0,
        }}>
          {/* Header */}
          <div style={{
            padding: '9px 14px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface)',
            flexShrink: 0,
          }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={13} color="var(--accent-primary)" />
              Email cần xử lý ngay
            </div>
            <button
              onClick={() => navigate('/inbox')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '11.5px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-primary)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              Hộp thư <ChevronRight size={12} />
            </button>
          </div>

          {/* Urgent Email Items */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            {isLoading ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', margin: 'auto' }}>
                <RotateCw size={16} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 6px', display: 'block' }} />
                Đang quét email...
              </div>
            ) : urgentEmails.length === 0 ? (
              <div style={{ padding: '30px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px', margin: 'auto' }}>
                <Inbox size={28} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.35 }} />
                <strong>Không có thư chờ xử lý gấp.</strong>
              </div>
            ) : (
              urgentEmails.map((email) => {
                const cat = email.primary_category
                let badgeClass = 'office-badge-neutral'
                let badgeLabel = 'Thông báo'
                if (cat === 'NEED_REPLY') { badgeClass = 'office-badge-reply'; badgeLabel = 'Cần phản hồi' }
                else if (cat === 'APPROVAL') { badgeClass = 'office-badge-approval'; badgeLabel = 'Chờ duyệt' }
                else if (cat === 'DEADLINE') { badgeClass = 'office-badge-deadline'; badgeLabel = 'Hạn chót' }
                else if (cat === 'TASK') { badgeClass = 'office-badge-task'; badgeLabel = 'Công việc' }

                return (
                  <div
                    key={email.id}
                    onClick={() => navigate(`/inbox?selected=${email.id}`)}
                    style={{
                      padding: '9px 12px',
                      borderBottom: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      transition: 'background 0.1s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {email.sender_name || email.sender_email}
                      </span>
                      <span className={`office-badge ${badgeClass}`} style={{ fontSize: '9.5px', padding: '1px 6px' }}>
                        {badgeLabel}
                      </span>
                    </div>

                    <div style={{ fontSize: '12px', fontWeight: email.is_read ? 500 : 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {email.subject || '(Không có tiêu đề)'}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }}>
                        {email.snippet ? email.snippet.slice(0, 45) + '...' : ''}
                      </div>
                      <span style={{ fontSize: '10.5px', color: 'var(--accent-primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                        Trả lời <ArrowRight size={9} />
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Mini Quick Categories Bar (Tích hợp chân cột phải, tiết kiệm diện tích) */}
          <div style={{
            padding: '8px 12px',
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
            flexWrap: 'wrap',
            flexShrink: 0,
          }}>
            <div style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Layers size={11} /> Lọc nhanh:
            </div>
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
              {quickCategories.slice(0, 4).map((c) => (
                <button
                  key={c.key}
                  onClick={() => navigate(`/inbox?category=${c.key}`)}
                  className={`office-badge ${c.badge}`}
                  style={{
                    cursor: 'pointer',
                    fontSize: '9.5px',
                    padding: '2px 6px',
                  }}
                >
                  {c.label} ({c.count})
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }

        /* ─── RESPONSIVE MULTI-DEVICE WORKSPACE LAYOUT ───────────────────── */
        .dashboard-container {
          padding: 12px 18px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          max-width: 1440px;
          margin: 0 auto;
          width: 100%;
          box-sizing: border-box;
        }

        .dashboard-header-bar {
          background-color: var(--bg-surface);
          border-radius: 10px;
          border: 1px solid var(--border-default);
          padding: 8px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          box-shadow: var(--shadow-xs);
          flex-shrink: 0;
        }

        .dashboard-header-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        .dashboard-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
          flex-shrink: 0;
        }

        .dashboard-stat-card {
          background-color: var(--bg-surface);
          border-radius: 10px;
          border: 1px solid var(--border-default);
          padding: 10px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          cursor: pointer;
          transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: var(--shadow-xs);
          min-width: 0;
        }

        .dashboard-workspace-grid {
          display: grid;
          grid-template-columns: 1.2fr 0.9fr;
          gap: 12px;
          flex: 1;
          min-height: 0;
        }

        /* 💻 Desktop & Laptop phổ thông: Vừa khít 1 màn hình (Zero-scroll) */
        @media (min-width: 1024px) {
          .dashboard-container {
            height: calc(100vh - 66px);
            overflow: hidden;
          }
        }

        /* 📱 Tablet (768px - 1023px): Cuộn dọc tự nhiên, thẻ 2x2 */
        @media (max-width: 1023px) {
          .dashboard-container {
            height: auto;
            min-height: 100%;
            overflow-y: auto;
            padding: 12px;
          }
          .dashboard-stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .dashboard-workspace-grid {
            grid-template-columns: 1fr;
            min-height: auto;
          }
        }

        /* 📱 Smartphone / Điện thoại (< 768px, iPhone, Android): Xếp chồng mượt mà */
        @media (max-width: 767px) {
          .dashboard-container {
            height: auto;
            min-height: 100%;
            overflow-y: auto;
            padding: 8px 10px;
            gap: 10px;
          }
          .dashboard-header-bar {
            flex-direction: column;
            align-items: stretch;
            padding: 10px 12px;
            gap: 8px;
          }
          .dashboard-header-actions {
            display: flex;
            align-items: center;
            justifyContent: space-between;
            flex-wrap: wrap;
            gap: 6px;
            width: 100%;
          }
          .hide-on-mobile {
            display: none !important;
          }
          .dashboard-stats-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 6px;
          }
          .dashboard-stat-card {
            padding: 8px 10px;
            gap: 6px;
          }
          .dashboard-workspace-grid {
            grid-template-columns: 1fr;
            min-height: auto;
            gap: 10px;
          }
        }

        /* Unified Office Badges */
        .office-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px 7px;
          border-radius: 5px;
          font-size: 10.5px;
          font-weight: 600;
          letter-spacing: 0.01em;
          border: 1px solid transparent;
        }

        .office-badge-deadline {
          background-color: var(--badge-deadline-bg);
          color: var(--badge-deadline-text);
          border-color: var(--badge-deadline-border);
        }

        .office-badge-approval {
          background-color: var(--badge-approval-bg);
          color: var(--badge-approval-text);
          border-color: var(--badge-approval-border);
        }

        .office-badge-task {
          background-color: var(--badge-task-bg);
          color: var(--badge-task-text);
          border-color: var(--badge-task-border);
        }

        .office-badge-reply {
          background-color: var(--badge-reply-bg);
          color: var(--badge-reply-text);
          border-color: var(--badge-reply-border);
        }

        .office-badge-meeting {
          background-color: var(--badge-meeting-bg);
          color: var(--badge-meeting-text);
          border-color: var(--badge-meeting-border);
        }

        .office-badge-neutral {
          background-color: var(--badge-neutral-bg);
          color: var(--badge-neutral-text);
          border-color: var(--badge-neutral-border);
        }
      `}</style>
    </div>
  )
}
