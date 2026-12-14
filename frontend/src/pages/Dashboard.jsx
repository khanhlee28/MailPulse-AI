import React, { useState, useEffect, useCallback, useId } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Mail,
  CheckSquare,
  Clock,
  RotateCw,
  Inbox,
  Activity,
  Calendar,
  CreditCard,
  CheckCircle2,
  MessageSquare,
  ChevronRight,
  ShieldCheck,
  ArrowUpRight,
  Layers,
  Check,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import './Dashboard.css'
import { analysisService } from '../services/analysisService'
import { emailService } from '../services/emailService'
import { syncService } from '../services/syncService'
import { connectedAccountService } from '../services/connectedAccountService'
import { actionService } from '../services/actionService'
import { deadlineService } from '../services/deadlineService'

const priorityCategories = {
  IMPORTANT: { label: 'Quan trọng', tone: 'approval' },
  APPROVAL: { label: 'Cần phê duyệt', tone: 'approval' },
  NEED_REPLY: { label: 'Cần phản hồi', tone: 'reply' },
  DEADLINE: { label: 'Hạn chót', tone: 'deadline' },
  TASK: { label: 'Công việc', tone: 'task' },
  MEETING: { label: 'Lịch họp', tone: 'meeting' },
  NOTIFICATION: { label: 'Thông báo', tone: 'neutral' },
  PROMOTION: { label: 'Quảng cáo', tone: 'neutral' },
  SPAM_OR_LOW_PRIORITY: { label: 'Ưu tiên thấp', tone: 'neutral' },
}

function EmailReceivedTime({ timestamp, today }) {
  if (!timestamp) return null
  const received = new Date(timestamp)
  if (Number.isNaN(received.getTime())) return null

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const date = received.toDateString()
  let label = received.toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' })
  if (date === today.toDateString()) {
    label = received.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  } else if (date === yesterday.toDateString()) {
    label = 'Hôm qua'
  }

  return <time dateTime={received.toISOString()} title={received.toLocaleString('vi-VN')}>{label}</time>
}

function EmailActivity({ emails, today, loading, unavailable }) {
  const fillId = useId()
  const [activeDay, setActiveDay] = useState(null)
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(date.getDate() - 6 + index)
    return {
      key: date.toDateString(),
      label: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][date.getDay()],
      fullLabel: date.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' }),
      count: 0,
    }
  })
  for (const email of emails) {
    const timestamp = email.internal_date || email.received_at
    if (!timestamp) continue
    const day = dates.find(({ key }) => key === new Date(timestamp).toDateString())
    if (day) day.count += 1
  }
  const total = dates.reduce((sum, day) => sum + day.count, 0)
  const step = Math.max(1, Math.ceil(Math.max(...dates.map(({ count }) => count)) / 4))
  const points = dates.map(({ count }, index) => ({ x: 24 + index * 92, y: 152 - count / (step * 4) * 136 }))
  const line = points.slice(1).reduce((path, point, index) => {
    const previous = points[index]
    const middle = (previous.x + point.x) / 2
    return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`
  }, `M ${points[0].x} ${points[0].y}`)
  const lastPoint = points[points.length - 1]
  const showChart = !loading && !unavailable && total > 0

  return (
    <section className="dashboard-panel email-activity">
      <div className="email-activity-heading">
        <div><h2>Hoạt động email</h2>{showChart && <p>Tính từ {emails.length} thư gần nhất</p>}</div>
        <span><Calendar size={14} aria-hidden="true" /> 7 ngày qua</span>
      </div>
      {!showChart ? (
        <div className="email-activity-empty">
          <Inbox size={25} aria-hidden="true" />
          <p>{loading ? 'Đang tải hoạt động…' : unavailable ? 'Không tải được dữ liệu email.' : 'Chưa có thư trong khoảng thời gian này.'}</p>
        </div>
      ) : (
        <div className="email-activity-chart" role="group" aria-label="Số thư theo ngày">
          <div className="email-activity-axis" aria-hidden="true">
            {[4, 3, 2, 1, 0].map((tick) => (
              <span key={tick} style={{ top: `${(152 - tick * 34) / 1.6}%` }}>{tick * step}</span>
            ))}
          </div>
          <div className="email-activity-plot" onPointerLeave={() => setActiveDay(null)}>
            <svg viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id={fillId} x2="0" y2="1">
                  <stop className="email-activity-fill-start" offset="0%" />
                  <stop className="email-activity-fill-end" offset="100%" />
                </linearGradient>
              </defs>
              {[16, 50, 84, 118, 152].map((y) => <line key={y} className="email-activity-grid" x1="0" y1={y} x2="600" y2={y} />)}
              <path fill={`url(#${fillId})`} d={`${line} L ${lastPoint.x} 152 H ${points[0].x} Z`} />
              <path className="email-activity-line" d={line} />
            </svg>
            {dates.map(({ key, label, fullLabel, count }, index) => (
              <div className="email-activity-day" key={key} style={{ left: `${points[index].x / 6}%` }}>
                <button
                  type="button"
                  className="email-activity-point"
                  style={{ top: `${points[index].y / 1.6}%` }}
                  aria-label={`${fullLabel}, ${count} email`}
                  onPointerEnter={() => setActiveDay(key)}
                  onFocus={() => setActiveDay(key)}
                  onBlur={() => setActiveDay(null)}
                  onClick={() => setActiveDay(key)}
                >
                  {activeDay === key && <span className="email-activity-tooltip" data-edge={index < 2 ? 'start' : index > 4 ? 'end' : undefined} aria-hidden="true">{count} email</span>}
                </button>
                <span className="email-activity-day-label" aria-hidden="true">{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

// Animated counter hook
function useCounter(target, duration = 450) {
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

// ─── 4 KPI STAT CARD WITH VISUAL PRIORITY HIERARCHY ─────────────────────────
function KpiStatCard({ icon: Icon, label, value, subtitle, onClick }) {
  const animated = useCounter(typeof value === 'number' ? value : 0)

  return (
    <button type="button" className="kpi-card" onClick={onClick}>
      <span className="dashboard-metric-icon"><Icon size={23} aria-hidden="true" /></span>
      <span className="dashboard-metric-text">
        <span>{label}</span>
        <strong>{typeof value === 'number' ? animated : value}</strong>
        <small>{subtitle}</small>
      </span>
      <ArrowUpRight size={15} className="dashboard-metric-arrow" aria-hidden="true" />
    </button>
  )
}

// ─── MAIN DASHBOARD (TRUNG TÂM ĐIỀU HÀNH 4 HÀNG CÂN ĐỐI) ───────────────────
export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [summary, setSummary] = useState(null)
  const [recentEmails, setRecentEmails] = useState([])
  const [emailLoadFailed, setEmailLoadFailed] = useState(false)
  const [actions, setActions] = useState([])
  const [deadlines, setDeadlines] = useState([])
  const [accounts, setAccounts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)
  const [notification, setNotification] = useState(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [activeTaskTab, setActiveTaskTab] = useState('deadlines') // 'actions' | 'deadlines'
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
      setEmailLoadFailed(e.status === 'rejected')
      if (e.status === 'fulfilled') setRecentEmails(e.value?.items || [])
      if (a.status === 'fulfilled') setAccounts(a.value || [])
      
      const loadedActs = acts.status === 'fulfilled' ? (acts.value || []) : []
      const loadedDls = dls.status === 'fulfilled' ? (dls.value || []) : []
      setActions(loadedActs)
      setDeadlines(loadedDls)

      // Thông minh: Tự động chuyển sang tab có dữ liệu trước!
      if (loadedActs.length === 0) {
        setActiveTaskTab('deadlines')
      } else {
        setActiveTaskTab('actions')
      }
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
      showNotif('danger', 'Đồng bộ thất bại. Kiểm tra kết nối mạng.')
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

  const categoryChips = [
    { key: 'DEADLINE', label: 'Hạn chót & Deadline', count: breakdown['DEADLINE'] || 0, badgeClass: 'office-badge-deadline', icon: Clock },
    { key: 'APPROVAL', label: 'Cần phê duyệt', count: breakdown['APPROVAL'] || 0, badgeClass: 'office-badge-approval', icon: ShieldCheck },
    { key: 'TASK', label: 'Dự án & Báo cáo', count: breakdown['TASK'] || 0, badgeClass: 'office-badge-task', icon: CheckSquare },
    { key: 'NEED_REPLY', label: 'Cần phản hồi', count: needReplyCount, badgeClass: 'office-badge-reply', icon: MessageSquare },
    { key: 'MEETING', label: 'Lịch họp', count: breakdown['MEETING'] || 0, badgeClass: 'office-badge-meeting', icon: Calendar },
    { key: 'NOTIFICATION', label: 'Biên lai & Thông báo', count: breakdown['NOTIFICATION'] || 0, badgeClass: 'office-badge-neutral', icon: CreditCard },
  ]

  return (
    <div className="dashboard-content-wrapper">

      {/* ─── TOAST NOTIFICATION ───────────────────────────────────────────── */}
      {notification && (
        <div className="dashboard-toast">
          <Activity size={13} />
          {notification.message}
        </div>
      )}

      {/* ─── HÀNG 1: THANH CHÀO MỪNG & TRẠNG THÁI HỆ THỐNG ────────────────── */}
      <div className="dashboard-row-1">
        <div className="dashboard-greeting">
          <time dateTime={currentTime.toLocaleDateString('sv-SE')}>{dateStr}</time>
          <h1>{greeting}{user?.full_name ? `, ${user.full_name}` : ''}!</h1>
          <p>{isLoading ? 'Đang tải tổng quan…' : summary
            ? `Có ${needReplyCount} thư cần phản hồi và ${pendingActionsCount} việc đang chờ xử lý.`
            : 'Chưa có số liệu tổng quan.'}</p>
        </div>

        {/* Nút thao tác nhanh Đồng bộ */}
        {accounts.some((account) => account.connection_status === 'connected' && account.sync_enabled) && <button
          onClick={handleSyncNow}
          disabled={isSyncing}
          className="dashboard-sync-btn"
        >
          <RotateCw size={13} style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
          <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ email'}</span>
        </button>}
      </div>

      {/* ─── HÀNG 2: 4 THẺ CHỈ SỐ KPI CÓ PHÂN CẤP ƯU TIÊN ─────────────────── */}
      <div className="dashboard-row-2">
        <KpiStatCard
          icon={MessageSquare}
          label="Cần phản hồi"
          value={needReplyCount}
          subtitle="Email đang chờ trả lời"
          onClick={() => navigate('/inbox?category=NEED_REPLY')}
        />
        <KpiStatCard
          icon={ShieldCheck}
          label="Cần phê duyệt"
          value={approvalCount}
          subtitle="Yêu cầu trình ký & duyệt"
          onClick={() => navigate('/inbox?category=APPROVAL')}
        />
        <KpiStatCard
          icon={Clock}
          label="Deadline sắp tới"
          value={upcomingDeadlinesCount}
          subtitle="Hạn chót trong 7 ngày tới"
          onClick={() => navigate('/deadlines')}
        />
        <KpiStatCard
          icon={CheckSquare}
          label="Việc cần làm"
          value={pendingActionsCount}
          subtitle="Hành động được trích xuất"
          onClick={() => navigate('/actions')}
        />
      </div>

      {/* ─── HÀNG 3: KHÔNG GIAN XỬ LÝ TRỰC TIẾP (TỶ LỆ 1.2 : 0.9) ─────────── */}
      <div className="dashboard-row-3">
        <EmailActivity emails={recentEmails} today={currentTime} loading={isLoading} unavailable={emailLoadFailed} />

        {/* CỘT TRÁI: Danh sách Deadline & Việc cần làm (Tự ưu tiên tab có dữ liệu) */}
        <div className="dashboard-panel">
          <div className="dashboard-panel-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                onClick={() => setActiveTaskTab('actions')}
                className={`panel-tab-btn ${activeTaskTab === 'actions' ? 'panel-tab-btn--active' : ''}`}
              >
                <CheckSquare size={13} />
                <span>Việc cần làm</span>
                <span className={`panel-tab-counter ${activeTaskTab === 'actions' ? 'panel-tab-counter--active' : ''}`}>
                  {actions.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTaskTab('deadlines')}
                className={`panel-tab-btn ${activeTaskTab === 'deadlines' ? 'panel-tab-btn--active' : ''}`}
              >
                <Clock size={13} />
                <span>Hạn chót sắp tới</span>
                <span className={`panel-tab-counter ${activeTaskTab === 'deadlines' ? 'panel-tab-counter--active' : ''}`}>
                  {deadlines.length}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate(activeTaskTab === 'actions' ? '/actions' : '/deadlines')}
              className="panel-view-all-btn"
            >
              <span>Xem tất cả</span>
              <ChevronRight size={13} />
            </button>
          </div>

          {/* List items with live in-place completion */}
          <div className="dashboard-panel-body">
            {isLoading ? (
              <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px' }}>
                <RotateCw size={16} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 8px', display: 'block' }} />
                Đang tải dữ liệu công việc...
              </div>
            ) : activeTaskTab === 'actions' ? (
              actions.length === 0 ? (
                <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', margin: 'auto' }}>
                  <CheckCircle2 size={30} color="var(--success)" style={{ margin: '0 auto 8px', display: 'block', opacity: 0.85 }} />
                  <strong>Tuyệt vời! Không còn việc tồn đọng.</strong>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                    Tất cả hành động trích xuất từ email đã được hoàn tất.
                  </div>
                </div>
              ) : (
                actions.map((act) => {
                  const isBusy = completingIds.has(`action-${act.id}`)
                  return (
                    <div key={act.id} className="task-item-row">
                      <button
                        type="button"
                        onClick={() => handleToggleAction(act.id)}
                        disabled={isBusy}
                        title="Đánh dấu hoàn thành"
                        className="task-checkbox"
                      >
                        {isBusy ? <RotateCw size={9} style={{ animation: 'spin 0.8s linear infinite' }} /> : null}
                      </button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {act.title}
                        </div>
                        {act.email_subject && (
                          <div
                            onClick={() => navigate(`/inbox?selected=${act.email_message_id}`)}
                            className="task-source-link"
                          >
                            <Mail size={10} />
                            <span>{act.email_subject}</span>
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
                <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', margin: 'auto' }}>
                  <Clock size={30} color="var(--info)" style={{ margin: '0 auto 8px', display: 'block', opacity: 0.85 }} />
                  <strong>Không có hạn chót nào trong tuần này.</strong>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                    Mọi deadline quan trọng đã được xử lý xong.
                  </div>
                </div>
              ) : (
                deadlines.map((dl) => {
                  const isBusy = completingIds.has(`dl-${dl.id}`)
                  return (
                    <div key={dl.id} className="task-item-row">
                      <button
                        type="button"
                        onClick={() => handleToggleDeadline(dl.id)}
                        disabled={isBusy}
                        title="Đánh dấu hoàn thành deadline"
                        className="task-checkbox"
                      >
                        {isBusy ? <RotateCw size={9} style={{ animation: 'spin 0.8s linear infinite' }} /> : null}
                      </button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {dl.raw_deadline_text}
                        </div>
                        {dl.email_subject && (
                          <div
                            onClick={() => navigate(`/inbox?selected=${dl.email_message_id}`)}
                            className="task-source-link"
                          >
                            <Mail size={10} />
                            <span>{dl.email_subject}</span>
                          </div>
                        )}
                      </div>

                      {(() => {
                        const isOverdue = dl.due_date && new Date(dl.due_date) < new Date()
                        return isOverdue ? (
                          <span className="office-badge" style={{ fontSize: '10px', background: 'var(--badge-deadline-bg)', color: 'var(--badge-deadline-text)', border: '1px solid var(--badge-deadline-border)', fontWeight: 700 }}>
                            Quá hạn
                          </span>
                        ) : (
                          <span className="office-badge office-badge-deadline" style={{ fontSize: '10px' }}>
                            Sắp đến hạn
                          </span>
                        )
                      })()}
                    </div>
                  )
                })
              )
            )}
          </div>
        </div>

        <section className="dashboard-panel dashboard-priority-panel">
          <div className="dashboard-priority-heading">
            <h2>Email đáng chú ý</h2>
            <button
              type="button"
              onClick={() => navigate('/inbox')}
              className="panel-view-all-btn"
            >
              Mở hộp thư <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="dashboard-panel-body">
            {isLoading ? (
              <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px' }}>
                <RotateCw size={16} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 8px', display: 'block' }} />
                Đang tải email…
              </div>
            ) : emailLoadFailed ? (
              <p className="dashboard-priority-empty">Không tải được danh sách email.</p>
            ) : urgentEmails.length === 0 ? (
              <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', margin: 'auto' }}>
                <Inbox size={30} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.35 }} />
                <strong>Chưa có email đáng chú ý.</strong>
              </div>
            ) : (
              urgentEmails.map((email) => {
                const category = priorityCategories[email.primary_category]
                const sender = email.sender_name || email.sender_email || 'Người gửi không xác định'

                return (
                  <button
                    type="button"
                    key={email.id}
                    onClick={() => navigate(`/inbox?selected=${email.id}`)}
                    className="dashboard-priority-row"
                  >
                    <span className="dashboard-priority-sender">
                      <span className="dashboard-priority-icon"><Mail size={15} aria-hidden="true" /></span>
                      <span title={sender}>{sender}</span>
                    </span>
                    <span className="dashboard-priority-subject">
                      {!email.is_read && <span className="dashboard-priority-unread" role="img" aria-label="Chưa đọc" />}
                      <strong title={email.subject || undefined}>{email.subject || '(Không có tiêu đề)'}</strong>
                    </span>
                    <span className="dashboard-priority-snippet">{email.snippet}</span>
                    <span className="dashboard-priority-meta">
                      {category && (
                        <span className="dashboard-priority-badge" style={{
                          '--priority-badge-bg': `var(--badge-${category.tone}-bg)`,
                          '--priority-badge-text': `var(--badge-${category.tone}-text)`,
                        }}>{category.label}</span>
                      )}
                      <span className="dashboard-priority-time"><EmailReceivedTime timestamp={email.internal_date || email.received_at} today={currentTime} /></span>
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </section>
      </div>

      {/* ─── HÀNG 4: THANH TỔNG QUAN PHÂN LOẠI AI (COMPACT CHIPS) ──────────── */}
      <div className="dashboard-row-4">
        <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Layers size={12} color="var(--accent-primary)" />
          <span>PHÂN LOẠI AI:</span>
        </div>

        <div className="dashboard-chips-container">
          {categoryChips.map((chip) => {
            const Icon = chip.icon
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => navigate(`/inbox?category=${chip.key}`)}
                className={`dashboard-chip ${chip.badgeClass}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Icon size={12} />
                  <span>{chip.label}</span>
                </div>
                <span className="dashboard-chip-count">{chip.count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ─── CSS STYLES FOR THE 4-ROW OFFICE DASHBOARD ───────────────────────── */}
      <style>{`
        .dashboard-content-wrapper {
          padding: 16px 24px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          max-width: 1280px;
          margin: 0 auto;
          width: 100%;
          box-sizing: border-box;
        }

        .dashboard-toast {
          position: fixed;
          top: 60px;
          right: 24px;
          z-index: 1000;
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 12.5px;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 7px;
          background-color: var(--success-bg);
          color: var(--success);
          border: 1px solid var(--success-border);
          box-shadow: var(--shadow-md);
        }

        /* Hàng 1: Header bar */
        .dashboard-row-1 {
          background-color: var(--bg-surface);
          border-radius: 12px;
          border: 1px solid var(--border-subtle);
          padding: 12px 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
        }

        .dashboard-sync-btn {
          padding: 6px 12px;
          border-radius: 8px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-surface);
          color: var(--text-secondary);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all 0.12s ease;
        }
        .dashboard-sync-btn:hover:not(:disabled) {
          background-color: var(--bg-surface-hover);
          border-color: var(--border-strong);
        }

        /* Hàng 2: 4 Thẻ KPI */
        .dashboard-row-2 {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
        }

        .kpi-card {
          background-color: var(--bg-surface);
          border-radius: 12px;
          border: 1px solid var(--border-subtle);
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .kpi-card:hover {
          transform: translateY(-1.5px);
          border-color: var(--accent-primary);
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
        }
        /* Hàng 3: 2 Cột Workspace */
        .dashboard-row-3 {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 14px;
          align-items: start;
        }

        .dashboard-panel {
          background-color: var(--bg-surface);
          border-radius: 14px;
          border: 1px solid var(--border-subtle);
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .dashboard-panel-header {
          padding: 10px 16px;
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          box-sizing: border-box;
          background-color: var(--bg-surface);
        }

        .panel-tab-btn {
          padding: 5px 11px;
          border-radius: 6px;
          border: none;
          background: transparent;
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 5px;
          transition: all 0.12s ease;
        }
        .panel-tab-btn--active {
          background-color: var(--accent-subtle);
          color: var(--accent-primary);
        }

        .panel-tab-counter {
          font-size: 10.5px;
          padding: 1px 5px;
          border-radius: 999px;
          background-color: var(--border-default);
          color: var(--text-muted);
        }
        .panel-tab-counter--active {
          background-color: var(--accent-primary);
          color: #ffffff;
        }

        .panel-view-all-btn {
          background: none;
          border: none;
          color: var(--text-muted);
          font-size: 11.5px;
          font-weight: 500;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 2px;
        }
        .panel-view-all-btn:hover {
          color: var(--accent-primary);
        }

        .dashboard-panel-body {
          max-height: 380px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }

        .task-item-row {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 10px 16px;
          border-bottom: 1px solid var(--border-subtle);
          transition: background 0.1s ease;
        }
        .task-item-row:hover {
          background-color: var(--bg-surface-hover);
        }

        .task-checkbox {
          margin-top: 2px;
          width: 16px;
          height: 16px;
          border-radius: 4px;
          border: 1.5px solid var(--border-strong);
          background-color: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          padding: 0;
          transition: all 0.15s ease;
        }
        .task-checkbox:hover {
          border-color: var(--success);
          background-color: var(--success-bg);
        }

        .task-source-link {
          font-size: 11px;
          color: var(--accent-primary);
          margin-top: 3px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-weight: 500;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* Hàng 4: Compact Chips */
        .dashboard-row-4 {
          background-color: var(--bg-surface);
          border-radius: 10px;
          border: 1px solid var(--border-subtle);
          padding: 8px 14px;
          display: flex;
          align-items: center;
          gap: 12px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          flex-wrap: wrap;
        }

        .dashboard-chips-container {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
          flex: 1;
        }

        .dashboard-chip {
          padding: 4px 10px;
          border-radius: 6px;
          border: 1px solid transparent;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          transition: all 0.12s ease;
        }
        .dashboard-chip:hover {
          filter: brightness(0.96);
          transform: translateY(-1px);
        }

        .dashboard-chip-count {
          font-size: 10.5px;
          font-weight: 700;
          padding: 1px 6px;
          border-radius: 999px;
          background: rgba(0, 0, 0, 0.08);
          margin-left: 4px;
        }

        /* ── Responsive Mobile & Tablet ──────────────────────────────────── */
        @media (max-width: 1024px) {
          .dashboard-row-2 {
            grid-template-columns: repeat(2, 1fr);
          }
          .dashboard-row-3 {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 768px) {
          .dashboard-content-wrapper {
            padding: 10px 12px;
            gap: 10px;
          }
          .dashboard-row-1 {
            flex-direction: column;
            align-items: stretch;
            padding: 10px;
          }
          .dashboard-sync-btn {
            justify-content: center;
          }
          .dashboard-row-2 {
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
          }
          .dashboard-row-4 {
            flex-direction: column;
            align-items: flex-start;
          }
        }
      `}</style>
    </div>
  )
}
