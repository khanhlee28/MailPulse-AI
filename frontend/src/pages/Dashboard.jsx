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
  Circle,
  MessageSquare,
  Megaphone,
  Trash2,
  ChevronRight,
  ShieldCheck,
  ArrowUpRight,
  AlertCircle,
  ExternalLink,
  Cpu,
  Layers,
  Check,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { analysisService } from '../services/analysisService'
import { emailService } from '../services/emailService'
import { syncService } from '../services/syncService'
import { connectedAccountService } from '../services/connectedAccountService'
import { actionService } from '../services/actionService'
import { deadlineService } from '../services/deadlineService'

// Animated counter hook
function useCounter(target, duration = 600) {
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

// ─── ACTION STAT CARD (Compact & Clickable) ─────────────────────────────────
function ActionStatCard({ icon: Icon, label, value, subtitle, badgeClass, onClick }) {
  const animated = useCounter(typeof value === 'number' ? value : 0)

  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderRadius: '12px',
        border: '1px solid var(--border-default)',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        minHeight: '110px',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
        boxShadow: 'var(--shadow-xs)',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        if (!onClick) return
        e.currentTarget.style.transform = 'translateY(-2px)'
        e.currentTarget.style.borderColor = 'var(--accent-primary)'
        e.currentTarget.style.boxShadow = 'var(--shadow-md)'
      }}
      onMouseLeave={(e) => {
        if (!onClick) return
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.borderColor = 'var(--border-default)'
        e.currentTarget.style.boxShadow = 'var(--shadow-xs)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className={`office-badge ${badgeClass}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <Icon size={13} strokeWidth={2.2} />
          {label}
        </span>
        <ArrowUpRight size={15} color="var(--text-dim)" style={{ opacity: 0.7 }} />
      </div>

      <div style={{ marginTop: '10px' }}>
        <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
          {typeof value === 'number' ? animated : value}
        </div>
        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', fontWeight: 500 }}>
          {subtitle}
        </div>
      </div>
    </div>
  )
}

// ─── MAIN DASHBOARD COMPONENT ────────────────────────────────────────────────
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
    setTimeout(() => setNotification(null), 4000)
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
      // Update count locally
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
    year: 'numeric',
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

  const categoryBreakdownList = [
    { key: 'DEADLINE', icon: Clock, title: 'Hạn chót & Deadline', count: breakdown['DEADLINE'] || 0, badgeClass: 'office-badge-deadline' },
    { key: 'APPROVAL', icon: ShieldCheck, title: 'Cần phê duyệt', count: breakdown['APPROVAL'] || 0, badgeClass: 'office-badge-approval' },
    { key: 'TASK', icon: CheckSquare, title: 'Dự án & Báo cáo', count: breakdown['TASK'] || 0, badgeClass: 'office-badge-task' },
    { key: 'NEED_REPLY', icon: MessageSquare, title: 'Cần phản hồi', count: needReplyCount, badgeClass: 'office-badge-reply' },
    { key: 'MEETING', icon: Calendar, title: 'Thư mời & Lịch họp', count: breakdown['MEETING'] || 0, badgeClass: 'office-badge-meeting' },
    { key: 'NOTIFICATION', icon: CreditCard, title: 'Biên lai & Thông báo', count: breakdown['NOTIFICATION'] || 0, badgeClass: 'office-badge-neutral' },
  ]

  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1360px', margin: '0 auto', width: '100%' }}>

      {/* ─── NOTIFICATION BANNER ───────────────────────────────────────────── */}
      {notification && (
        <div style={{
          padding: '10px 16px',
          borderRadius: '8px',
          fontSize: '13px',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: notification.type === 'success' ? 'var(--success-bg)' : notification.type === 'danger' ? 'var(--danger-bg)' : 'var(--warning-bg)',
          color: notification.type === 'success' ? 'var(--success)' : notification.type === 'danger' ? 'var(--danger)' : 'var(--warning)',
          border: `1px solid ${notification.type === 'success' ? 'var(--success-border)' : notification.type === 'danger' ? 'var(--danger-border)' : 'var(--warning-border)'}`,
          animation: 'fadeIn 0.2s ease',
        }}>
          <Activity size={14} />
          {notification.message}
        </div>
      )}

      {/* ─── 1. COMPACT OFFICE HEADER ("Bàn làm việc buổi sáng") ────────────── */}
      <div style={{
        backgroundColor: 'var(--bg-surface)',
        borderRadius: '12px',
        border: '1px solid var(--border-default)',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        boxShadow: 'var(--shadow-xs)',
      }}>
        {/* Left: Greeting & Status overview */}
        <div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'capitalize' }}>
            {dateStr}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '2px', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.01em' }}>
              {greeting}, {(user?.full_name || 'Khánh').split(' ').pop()} 👋
            </h1>
            <span style={{ color: 'var(--border-strong)', fontSize: '12px' }}>•</span>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>
                <strong>{pendingActionsCount + upcomingDeadlinesCount}</strong> việc cần xử lý hôm nay
              </span>
              <span style={{ color: 'var(--border-strong)' }}>•</span>
              <span>
                <strong>{approvalCount}</strong> thư chờ duyệt
              </span>
            </div>
          </div>
        </div>

        {/* Right: Quick Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={handleSyncNow}
            disabled={isSyncing}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: isSyncing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (!isSyncing) e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
            }}
            onMouseLeave={(e) => {
              if (!isSyncing) e.currentTarget.style.backgroundColor = 'var(--bg-surface)'
            }}
          >
            <RotateCw size={13} style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
            {isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ'}
          </button>

          <button
            onClick={() => navigate('/compose')}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--accent-primary)',
              color: '#ffffff',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 1px 2px rgba(79, 70, 229, 0.2)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--accent-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--accent-primary)')}
          >
            <PenLine size={13} />
            Soạn thư
          </button>
        </div>
      </div>

      {/* ─── 2. ACTION-FOCUSED STAT CARDS (4 Cards) ────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
        <ActionStatCard
          icon={MessageSquare}
          label="Cần phản hồi"
          value={needReplyCount}
          subtitle="Email đang đợi bạn trả lời"
          badgeClass="office-badge-reply"
          onClick={() => navigate('/inbox?category=NEED_REPLY')}
        />
        <ActionStatCard
          icon={ShieldCheck}
          label="Cần phê duyệt"
          value={approvalCount}
          subtitle="Yêu cầu trình ký & xét duyệt"
          badgeClass="office-badge-approval"
          onClick={() => navigate('/inbox?category=APPROVAL')}
        />
        <ActionStatCard
          icon={Clock}
          label="Deadline hôm nay"
          value={upcomingDeadlinesCount}
          subtitle="Hạn chót trong 7 ngày tới"
          badgeClass="office-badge-deadline"
          onClick={() => navigate('/deadlines')}
        />
        <ActionStatCard
          icon={CheckSquare}
          label="Việc cần làm"
          value={pendingActionsCount}
          subtitle="Hành động được AI trích xuất"
          badgeClass="office-badge-task"
          onClick={() => navigate('/actions')}
        />
      </div>

      {/* ─── 3. ACTION-FIRST 2-COLUMN WORKSPACE ─────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr', gap: '16px', alignItems: 'start' }}>

        {/* LEFT COLUMN: Urgent Tasks & Deadlines (Interactive completion) */}
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '12px',
          border: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-xs)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}>
          {/* Header with Switch Tabs */}
          <div style={{
            padding: '12px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                onClick={() => setActiveTaskTab('actions')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: activeTaskTab === 'actions' ? 'var(--accent-subtle)' : 'transparent',
                  color: activeTaskTab === 'actions' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease',
                }}
              >
                <CheckSquare size={13} />
                Việc cần làm
                <span style={{
                  fontSize: '11px',
                  padding: '1px 6px',
                  borderRadius: '999px',
                  backgroundColor: activeTaskTab === 'actions' ? 'var(--accent-primary)' : 'var(--border-default)',
                  color: activeTaskTab === 'actions' ? '#fff' : 'var(--text-muted)',
                }}>
                  {actions.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTaskTab('deadlines')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: activeTaskTab === 'deadlines' ? 'var(--accent-subtle)' : 'transparent',
                  color: activeTaskTab === 'deadlines' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease',
                }}
              >
                <Clock size={13} />
                Hạn chót sắp tới
                <span style={{
                  fontSize: '11px',
                  padding: '1px 6px',
                  borderRadius: '999px',
                  backgroundColor: activeTaskTab === 'deadlines' ? 'var(--accent-primary)' : 'var(--border-default)',
                  color: activeTaskTab === 'deadlines' ? '#fff' : 'var(--text-muted)',
                }}>
                  {deadlines.length}
                </span>
              </button>
            </div>

            <button
              onClick={() => navigate(activeTaskTab === 'actions' ? '/actions' : '/deadlines')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-primary)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              Xem tất cả <ChevronRight size={13} />
            </button>
          </div>

          {/* List items */}
          <div style={{ minHeight: '280px', display: 'flex', flexDirection: 'column' }}>
            {isLoading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                <RotateCw size={18} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 8px', display: 'block' }} />
                Đang tải dữ liệu công việc...
              </div>
            ) : activeTaskTab === 'actions' ? (
              actions.length === 0 ? (
                <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', margin: 'auto' }}>
                  <CheckCircle2 size={32} color="var(--success)" style={{ margin: '0 auto 10px', display: 'block', opacity: 0.8 }} />
                  <strong>Tuyệt vời! Không còn việc tồn đọng.</strong>
                  <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '4px' }}>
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
                        gap: '12px',
                        padding: '12px 18px',
                        borderBottom: '1px solid var(--border-subtle)',
                        transition: 'background 0.12s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      {/* Interactive completion checkbox */}
                      <button
                        onClick={() => handleToggleAction(act.id)}
                        disabled={isBusy}
                        title="Đánh dấu hoàn thành"
                        style={{
                          marginTop: '2px',
                          width: '18px',
                          height: '18px',
                          borderRadius: '4px',
                          border: '1.5px solid var(--border-strong)',
                          backgroundColor: 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                          padding: 0,
                          transition: 'all 0.15s ease',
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
                        {isBusy ? (
                          <RotateCw size={10} style={{ animation: 'spin 0.8s linear infinite' }} />
                        ) : null}
                      </button>

                      {/* Title & Email reference */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                          {act.title}
                        </div>
                        {act.description && (
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {act.description}
                          </div>
                        )}
                        {act.email_subject && (
                          <div
                            onClick={() => navigate(`/inbox?selected=${act.email_message_id}`)}
                            style={{
                              fontSize: '11px',
                              color: 'var(--accent-primary)',
                              marginTop: '4px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontWeight: 500,
                            }}
                          >
                            <Mail size={11} /> {act.email_subject}
                          </div>
                        )}
                      </div>

                      {/* Quick assignee or badge */}
                      {act.assignee && (
                        <span className="office-badge office-badge-neutral" style={{ fontSize: '10.5px' }}>
                          {act.assignee}
                        </span>
                      )}
                    </div>
                  )
                })
              )
            ) : (
              deadlines.length === 0 ? (
                <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', margin: 'auto' }}>
                  <Clock size={32} color="var(--info)" style={{ margin: '0 auto 10px', display: 'block', opacity: 0.8 }} />
                  <strong>Không có hạn chót nào trong tuần này.</strong>
                  <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '4px' }}>
                    Bạn đã giải quyết mọi mốc thời gian quan trọng.
                  </div>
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
                        gap: '12px',
                        padding: '12px 18px',
                        borderBottom: '1px solid var(--border-subtle)',
                        transition: 'background 0.12s ease',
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
                          width: '18px',
                          height: '18px',
                          borderRadius: '4px',
                          border: '1.5px solid var(--border-strong)',
                          backgroundColor: 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                          padding: 0,
                          transition: 'all 0.15s ease',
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
                        {isBusy ? (
                          <RotateCw size={10} style={{ animation: 'spin 0.8s linear infinite' }} />
                        ) : null}
                      </button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                          {dl.raw_deadline_text}
                        </div>
                        {dl.email_subject && (
                          <div
                            onClick={() => navigate(`/inbox?selected=${dl.email_message_id}`)}
                            style={{
                              fontSize: '11px',
                              color: 'var(--accent-primary)',
                              marginTop: '4px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontWeight: 500,
                            }}
                          >
                            <Mail size={11} /> {dl.email_subject}
                          </div>
                        )}
                      </div>

                      <span className="office-badge office-badge-deadline" style={{ fontSize: '10.5px' }}>
                        Sắp đến hạn
                      </span>
                    </div>
                  )
                })
              )
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Action Inbox (Urgent / Need reply / Approval) */}
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '12px',
          border: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-xs)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}>
          {/* Header */}
          <div style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface)',
          }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Sparkles size={14} color="var(--accent-primary)" />
              Email cần xử lý ngay
            </div>
            <button
              onClick={() => navigate('/inbox')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-primary)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              Hộp thư <ChevronRight size={13} />
            </button>
          </div>

          {/* Urgent Email Items */}
          <div style={{ minHeight: '280px', display: 'flex', flexDirection: 'column' }}>
            {isLoading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                <RotateCw size={18} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 8px', display: 'block' }} />
                Đang quét email ưu tiên...
              </div>
            ) : urgentEmails.length === 0 ? (
              <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', margin: 'auto' }}>
                <Inbox size={32} style={{ margin: '0 auto 10px', display: 'block', opacity: 0.35 }} />
                <strong>Không có thư chờ phản hồi khẩn.</strong>
                <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '4px' }}>
                  Hộp thư của bạn đã được sắp xếp gọn gàng.
                </div>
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
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      transition: 'background 0.12s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {email.sender_name || email.sender_email}
                      </span>
                      <span className={`office-badge ${badgeClass}`} style={{ fontSize: '10px' }}>
                        {badgeLabel}
                      </span>
                    </div>

                    <div style={{ fontSize: '12.5px', fontWeight: email.is_read ? 500 : 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {email.subject || '(Không có tiêu đề)'}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }}>
                        {email.snippet ? email.snippet.slice(0, 50) + '...' : ''}
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--accent-primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                        Trả lời <ArrowRight size={10} />
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* ─── 4. SECONDARY SECTION: SMART AI CATEGORIZATION & ENGINE STATUS ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '16px', alignItems: 'start' }}>

        {/* AI Category Grid (Compact & Crisp) */}
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '12px',
          border: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-xs)',
          padding: '16px 20px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h2 style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Layers size={14} color="var(--accent-primary)" />
              Phân loại thông minh bởi AI
            </h2>
            <button
              onClick={() => navigate('/inbox')}
              style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              Xem hộp thư <ArrowRight size={12} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
            {categoryBreakdownList.map((cat) => {
              const Icon = cat.icon
              return (
                <div
                  key={cat.key}
                  onClick={() => navigate(`/inbox?category=${cat.key}`)}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
                    e.currentTarget.style.borderColor = 'var(--accent-primary)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--bg-surface)'
                    e.currentTarget.style.borderColor = 'var(--border-default)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <span className={`office-badge ${cat.badgeClass}`} style={{ padding: '4px', borderRadius: '6px' }}>
                      <Icon size={13} />
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {cat.title}
                    </span>
                  </div>
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: cat.count > 0 ? 'var(--text-primary)' : 'var(--text-dim)' }}>
                    {cat.count}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* AI Local Engine Health Card (Privacy-first On-Premise) */}
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '12px',
          border: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-xs)',
          padding: '16px',
        }}>
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '12px' }}>
            <Cpu size={14} color="var(--accent-primary)" />
            Động cơ AI Cục bộ (On-Premise)
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Mô hình AI:</span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Ollama (qwen2.5:3b)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Chế độ xử lý:</span>
              <span className="office-badge office-badge-reply" style={{ fontSize: '10.5px' }}>
                Offline • Bảo mật 100%
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Email đã phân tích:</span>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{summary?.analyzed_emails ?? 0}</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/personas')}
            style={{
              marginTop: '12px',
              width: '100%',
              padding: '7px',
              borderRadius: '6px',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-surface-subtle)',
              color: 'var(--text-secondary)',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-subtle)')}
          >
            <Sparkles size={12} color="var(--accent-primary)" />
            Cấu hình AI Personas
          </button>
        </div>

      </div>

      <style>{`
        @keyframes spin { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }

        /* Unified Office Badges */
        .office-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 8px;
          border-radius: 6px;
          font-size: 11px;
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
