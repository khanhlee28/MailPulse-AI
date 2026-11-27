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
import { analysisService } from '../services/analysisService'
import { emailService } from '../services/emailService'
import { syncService } from '../services/syncService'
import { connectedAccountService } from '../services/connectedAccountService'
import { actionService } from '../services/actionService'
import { deadlineService } from '../services/deadlineService'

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
function KpiStatCard({ icon: Icon, label, value, subtitle, badgeClass, variant = 'neutral', isHot, onClick }) {
  const animated = useCounter(typeof value === 'number' ? value : 0)

  return (
    <div
      onClick={onClick}
      className={`kpi-card ${isHot ? `kpi-card--hot kpi-card--hot-${variant}` : ''}`}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className={`office-badge ${badgeClass}`} style={{ gap: '7px' }}>
          <Icon size={13} strokeWidth={2.4} />
          <span>{label}</span>
        </span>
        <ArrowUpRight size={14} color="var(--text-dim)" style={{ opacity: 0.6 }} />
      </div>

      <div style={{ marginTop: '6px' }}>
        <div style={{ fontSize: '30px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1, letterSpacing: '-0.03em' }}>
          {typeof value === 'number' ? animated : value}
        </div>
        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '3px', fontWeight: 500 }}>
          {subtitle}
        </div>
      </div>
    </div>
  )
}

// ─── MAIN DASHBOARD (TRUNG TÂM ĐIỀU HÀNH 4 HÀNG CÂN ĐỐI) ───────────────────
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
      
      const loadedActs = acts.status === 'fulfilled' ? (acts.value || []) : []
      const loadedDls = dls.status === 'fulfilled' ? (dls.value || []) : []
      setActions(loadedActs)
      setDeadlines(loadedDls)

      // Thông minh: Tự động chuyển sang tab có dữ liệu trước!
      if (loadedActs.length === 0 && loadedDls.length > 0) {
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
          <h1 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.01em' }}>
            {greeting}, {(user?.full_name || 'Khánh').split(' ').pop()} 👋
          </h1>
          <span className="hide-on-mobile" style={{ color: 'var(--border-strong)', fontSize: '11px' }}>•</span>
          <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span className="hide-on-mobile" style={{ textTransform: 'capitalize', color: 'var(--text-muted)' }}>{dateStr}:</span>
            <span>
              <strong>{pendingActionsCount + upcomingDeadlinesCount}</strong> việc cần xử lý hôm nay
            </span>
            <span style={{ color: 'var(--border-strong)' }}>•</span>
            <span>
              <strong>{approvalCount}</strong> thư chờ duyệt
            </span>
          </div>
        </div>

        {/* Nút thao tác nhanh Đồng bộ */}
        <button
          onClick={handleSyncNow}
          disabled={isSyncing}
          className="dashboard-sync-btn"
        >
          <RotateCw size={13} style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
          <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ email'}</span>
        </button>
      </div>

      {/* ─── HÀNG 2: 4 THẺ CHỈ SỐ KPI CÓ PHÂN CẤP ƯU TIÊN ─────────────────── */}
      <div className="dashboard-row-2">
        <KpiStatCard
          icon={MessageSquare}
          label="Cần phản hồi"
          value={needReplyCount}
          subtitle="Email đang chờ trả lời"
          badgeClass="office-badge-reply"
          variant="reply"
          isHot={needReplyCount > 0}
          onClick={() => navigate('/inbox?category=NEED_REPLY')}
        />
        <KpiStatCard
          icon={ShieldCheck}
          label="Cần phê duyệt"
          value={approvalCount}
          subtitle="Yêu cầu trình ký & duyệt"
          badgeClass="office-badge-approval"
          variant="approval"
          isHot={approvalCount > 0}
          onClick={() => navigate('/inbox?category=APPROVAL')}
        />
        <KpiStatCard
          icon={Clock}
          label="Deadline hôm nay"
          value={upcomingDeadlinesCount}
          subtitle="Hạn chót trong 7 ngày tới"
          badgeClass="office-badge-deadline"
          variant="deadline"
          isHot={upcomingDeadlinesCount > 0}
          onClick={() => navigate('/deadlines')}
        />
        <KpiStatCard
          icon={CheckSquare}
          label="Việc cần làm"
          value={pendingActionsCount}
          subtitle="Hành động được trích xuất"
          badgeClass="office-badge-task"
          variant="task"
          isHot={pendingActionsCount > 0}
          onClick={() => navigate('/actions')}
        />
      </div>

      {/* ─── HÀNG 3: KHÔNG GIAN XỬ LÝ TRỰC TIẾP (TỶ LỆ 1.2 : 0.9) ─────────── */}
      <div className="dashboard-row-3">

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

        {/* CỘT PHẢI: Email cần xử lý ngay */}
        <div className="dashboard-panel">
          <div className="dashboard-panel-header">
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={14} color="var(--accent-primary)" />
              <span>Email cần xử lý ngay</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/inbox')}
              className="panel-view-all-btn"
              style={{ marginLeft: 'auto' }}
            >
              <span>Hộp thư</span>
              <ChevronRight size={13} />
            </button>
          </div>

          <div className="dashboard-panel-body">
            {isLoading ? (
              <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px' }}>
                <RotateCw size={16} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 8px', display: 'block' }} />
                Đang quét email ưu tiên...
              </div>
            ) : urgentEmails.length === 0 ? (
              <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', margin: 'auto' }}>
                <Inbox size={30} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.35 }} />
                <strong>Không có thư chờ xử lý gấp.</strong>
                <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  Hộp thư của bạn đã được dọn dẹp sạch sẽ.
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
                    className="urgent-email-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {email.sender_name || email.sender_email}
                      </span>
                      <span className={`office-badge ${badgeClass}`} style={{ fontSize: '9.5px' }}>
                        {badgeLabel}
                      </span>
                    </div>

                    <div style={{ fontSize: '12.5px', fontWeight: email.is_read ? 500 : 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {email.subject || '(Không có tiêu đề)'}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }}>
                        {email.snippet ? email.snippet.slice(0, 50) + '...' : ''}
                      </div>
                      <span className="urgent-reply-btn">
                        <span>Trả lời</span>
                        <ArrowRight size={10} />
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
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
          border: 1px solid var(--border-default);
          padding: 12px 18px;
          display: flex;
          align-items: center;
          justifyContent: space-between;
          gap: 12px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
        }

        .dashboard-sync-btn {
          padding: 6px 12px;
          border-radius: 8px;
          border: 1px solid var(--border-default);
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
          border: 1px solid var(--border-default);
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
        .kpi-card--hot {
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
        }
        .kpi-card--hot-reply {
          border-color: rgba(6, 182, 212, 0.45);
          background: linear-gradient(180deg, var(--bg-surface) 0%, rgba(6, 182, 212, 0.05) 100%);
        }
        .kpi-card--hot-approval {
          border-color: rgba(245, 158, 11, 0.45);
          background: linear-gradient(180deg, var(--bg-surface) 0%, rgba(245, 158, 11, 0.05) 100%);
        }
        .kpi-card--hot-deadline {
          border-color: rgba(239, 68, 68, 0.45);
          background: linear-gradient(180deg, var(--bg-surface) 0%, rgba(239, 68, 68, 0.05) 100%);
        }
        .kpi-card--hot-task {
          border-color: rgba(59, 130, 246, 0.45);
          background: linear-gradient(180deg, var(--bg-surface) 0%, rgba(59, 130, 246, 0.05) 100%);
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
          border: 1px solid var(--border-default);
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

        .urgent-email-row {
          padding: 10px 14px;
          border-bottom: 1px solid var(--border-subtle);
          cursor: pointer;
          transition: background 0.1s ease;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .urgent-email-row:hover {
          background-color: var(--bg-surface-hover);
        }

        .urgent-reply-btn {
          font-size: 11px;
          color: var(--accent-primary);
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 2px;
        }

        /* Hàng 4: Compact Chips */
        .dashboard-row-4 {
          background-color: var(--bg-surface);
          border-radius: 10px;
          border: 1px solid var(--border-default);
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
