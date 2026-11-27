import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Inbox as InboxIcon,
  Mail,
  Star,
  Paperclip,
  RotateCw,
  Clock,
  Sparkles,
  Plus,
  Search,
  X,
  Calendar,
  CreditCard,
  ShieldCheck,
  MessageSquare,
  Megaphone,
  Trash2,
  CheckSquare,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { emailService } from '../services/emailService'
import { syncService } from '../services/syncService'
import { connectedAccountService } from '../services/connectedAccountService'
import { analysisService } from '../services/analysisService'
import EmailList from '../components/EmailList'
import ReadingStudio from '../components/ReadingStudio'
import EmailComposer from '../components/EmailComposer'

const AI_CATEGORIES = [
  { id: 'DEADLINE', label: 'Hạn chót & Deadline', icon: Clock, color: '#ef4444' },
  { id: 'TASK', label: 'Dự án & Báo cáo', icon: CheckSquare, color: '#3b82f6' },
  { id: 'MEETING', label: 'Thư mời & Lịch họp', icon: Calendar, color: '#8b5cf6' },
  { id: 'NOTIFICATION', label: 'Biên lai & Giao dịch', icon: CreditCard, color: '#10b981' },
  { id: 'APPROVAL', label: 'Cần phê duyệt', icon: ShieldCheck, color: '#f59e0b' },
  { id: 'NEED_REPLY', label: 'Cần phản hồi', icon: MessageSquare, color: '#06b6d4' },
  { id: 'PROMOTION', label: 'Quảng cáo & Ưu đãi', icon: Megaphone, color: '#ec4899' },
  { id: 'SPAM_OR_LOW_PRIORITY', label: 'Thư rác & Thấp', icon: Trash2, color: '#6b7280' },
]

export default function Inbox() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  // State
  const [emails, setEmails] = useState([])
  const [accounts, setAccounts] = useState([])
  const [selectedAccountId, setSelectedAccountId] = useState(null)
  const [activeFilter, setActiveFilter] = useState('all') // 'all', 'unread', 'starred', 'attachment'
  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get('category') || null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(25)
  const [totalEmails, setTotalEmails] = useState(0)
  const [dashboardSummary, setDashboardSummary] = useState(null)

  // Focused email for keyboard navigation (J/K)
  const [focusedEmailId, setFocusedEmailId] = useState(null)

  // Selected Email for Full Reading View
  const [selectedEmailId, setSelectedEmailId] = useState(() => {
    const fromUrl = searchParams.get('selected') || searchParams.get('id')
    return fromUrl ? parseInt(fromUrl, 10) : null
  })

  // Loading & Sync states
  const [isLoadingEmails, setIsLoadingEmails] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [notification, setNotification] = useState(null)
  const [isComposeModalOpen, setIsComposeModalOpen] = useState(false)

  // Listen for global URL search parameter from AppShell or direct navigation
  useEffect(() => {
    const urlQuery = searchParams.get('q') || ''
    if (urlQuery !== searchQuery) {
      setSearchQuery(urlQuery)
      setPage(1)
    }

    const urlCat = searchParams.get('category') || null
    if (urlCat !== selectedCategory) {
      setSelectedCategory(urlCat)
      setPage(1)
    }

    const urlSelected = searchParams.get('selected') || searchParams.get('id')
    if (urlSelected) {
      const parsed = parseInt(urlSelected, 10)
      if (parsed && parsed !== selectedEmailId) {
        setSelectedEmailId(parsed)
      }
    } else if (urlSelected === null && selectedEmailId !== null) {
      setSelectedEmailId(null)
    }
  }, [searchParams])

  // Select a category filter
  const handleSelectCategory = (catId) => {
    const newParams = new URLSearchParams(searchParams)
    if (catId && catId !== selectedCategory) {
      newParams.set('category', catId)
      setSelectedCategory(catId)
    } else {
      newParams.delete('category')
      setSelectedCategory(null)
    }
    newParams.delete('selected')
    newParams.delete('id')
    setSelectedEmailId(null)
    setPage(1)
    setSearchParams(newParams, { replace: true })
  }

  // Select an email and synchronize URL search param without reload
  const handleSelectEmail = (id) => {
    setSelectedEmailId(id)
    if (id) setFocusedEmailId(id)
    const newParams = new URLSearchParams(searchParams)
    if (id) {
      newParams.set('selected', id)
    } else {
      newParams.delete('selected')
      newParams.delete('id')
    }
    setSearchParams(newParams, { replace: true })
  }

  // Load connected accounts
  const loadAccounts = useCallback(async () => {
    try {
      const data = await connectedAccountService.getAccounts()
      setAccounts(data || [])
    } catch (err) {
      console.error('Failed to load accounts:', err)
    }
  }, [])

  // Load dashboard summary counts
  const loadDashboardSummary = useCallback(async () => {
    try {
      const summary = await analysisService.getDashboardSummary()
      setDashboardSummary(summary)
    } catch {
      setDashboardSummary(null)
    }
  }, [])

  // Load emails based on current filters
  const loadEmails = useCallback(async () => {
    setIsLoadingEmails(true)
    try {
      const params = {
        page,
        page_size: pageSize,
      }
      if (selectedAccountId) {
        params.account_id = selectedAccountId
      }
      if (activeFilter === 'unread') {
        params.is_read = false
      } else if (activeFilter === 'starred') {
        params.is_starred = true
      } else if (activeFilter === 'attachment') {
        params.has_attachment = true
      }
      if (searchQuery.trim()) {
        params.search = searchQuery.trim()
      }
      if (selectedCategory) {
        params.category = selectedCategory
      }

      const res = await emailService.getEmails(params)
      const items = res.items || []
      setEmails(items)
      setTotalEmails(res.total || 0)

      if (items.length > 0 && !focusedEmailId) {
        setFocusedEmailId(items[0].id)
      }
    } catch (err) {
      console.error('Failed to load emails:', err)
      setNotification({
        type: 'danger',
        message: err.response?.data?.detail || 'Không thể tải danh sách email.',
      })
    } finally {
      setIsLoadingEmails(false)
    }
  }, [page, pageSize, selectedAccountId, activeFilter, searchQuery, selectedCategory])

  useEffect(() => {
    loadAccounts()
    loadDashboardSummary()
  }, [loadAccounts, loadDashboardSummary])

  useEffect(() => {
    loadEmails()
  }, [loadEmails])

  // Handle manual sync
  const handleSyncNow = async () => {
    const targetAccounts = selectedAccountId
      ? accounts.filter((a) => a.id === selectedAccountId)
      : accounts.filter((a) => a.sync_enabled && a.connection_status === 'connected')

    if (targetAccounts.length === 0) {
      setNotification({
        type: 'danger',
        message: 'Chưa có tài khoản kết nối hoạt động để đồng bộ.',
      })
      return
    }

    setIsSyncing(true)
    setNotification(null)

    try {
      let totalSynced = 0
      for (const acc of targetAccounts) {
        try {
          try {
            const res = await syncService.incrementalSync(acc.id)
            totalSynced += res.synced_messages || 0
          } catch {
            const res = await syncService.initialSync(acc.id)
            totalSynced += res.synced_messages || 0
          }
        } catch (accountErr) {
          console.warn(`Sync failed for account ${acc.email_address}:`, accountErr)
        }
      }

      setNotification({
        type: 'success',
        message: `Đồng bộ & AI phân tích thành công! Đã xử lý ${totalSynced} thư.`,
      })
      await loadEmails()
      await loadDashboardSummary()
    } catch (err) {
      console.error('Sync failed:', err)
      setNotification({
        type: 'danger',
        message: err.response?.data?.detail || 'Đồng bộ thất bại. Vui lòng thử lại.',
      })
    } finally {
      setIsSyncing(false)
    }
  }

  // Toggle star status locally
  const handleToggleStar = (emailId, isStarred) => {
    setEmails((prev) =>
      prev.map((m) => (m.id === emailId ? { ...m, is_starred: isStarred } : m))
    )
  }

  // ─── KEYBOARD SHORTCUTS (Linear & Gmail style: J/K/Enter/Esc/R/E) ──────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't intercept when user is typing in form inputs or modals
      const tag = e.target.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) {
        return
      }

      // 1. Reading View Active:
      if (selectedEmailId) {
        if (e.key === 'Escape') {
          e.preventDefault()
          handleSelectEmail(null)
          return
        }
        if (e.key === 'j' || e.key === 'ArrowDown') {
          e.preventDefault()
          const idx = emails.findIndex((m) => m.id === selectedEmailId)
          if (idx !== -1 && idx < emails.length - 1) {
            handleSelectEmail(emails[idx + 1].id)
          }
          return
        }
        if (e.key === 'k' || e.key === 'ArrowUp') {
          e.preventDefault()
          const idx = emails.findIndex((m) => m.id === selectedEmailId)
          if (idx > 0) {
            handleSelectEmail(emails[idx - 1].id)
          }
          return
        }
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault()
          window.dispatchEvent(
            new CustomEvent('mailpulse:reply-shortcut', { detail: { emailId: selectedEmailId } })
          )
          return
        }
        if (e.key === 'e' || e.key === 'E') {
          e.preventDefault()
          setEmails((prev) =>
            prev.map((m) => (m.id === selectedEmailId ? { ...m, is_read: !m.is_read } : m))
          )
          return
        }
      }

      // 2. List View Active:
      if (!selectedEmailId) {
        if (e.key === 'j' || e.key === 'ArrowDown') {
          e.preventDefault()
          if (!emails.length) return
          const currentIdx = emails.findIndex((m) => m.id === focusedEmailId)
          if (currentIdx === -1 || currentIdx >= emails.length - 1) {
            setFocusedEmailId(emails[0].id)
          } else {
            setFocusedEmailId(emails[currentIdx + 1].id)
          }
          return
        }
        if (e.key === 'k' || e.key === 'ArrowUp') {
          e.preventDefault()
          if (!emails.length) return
          const currentIdx = emails.findIndex((m) => m.id === focusedEmailId)
          if (currentIdx > 0) {
            setFocusedEmailId(emails[currentIdx - 1].id)
          } else {
            setFocusedEmailId(emails[emails.length - 1].id)
          }
          return
        }
        if (e.key === 'Enter') {
          e.preventDefault()
          if (focusedEmailId) {
            handleSelectEmail(focusedEmailId)
          }
          return
        }
        if (e.key === 'e' || e.key === 'E') {
          e.preventDefault()
          if (focusedEmailId) {
            setEmails((prev) =>
              prev.map((m) => (m.id === focusedEmailId ? { ...m, is_read: !m.is_read } : m))
            )
          }
          return
        }
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault()
          setIsComposeModalOpen(true)
          return
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedEmailId, focusedEmailId, emails])

  const folderItems = [
    { id: 'all', label: 'Tất cả thư', icon: InboxIcon },
    { id: 'unread', label: 'Chưa đọc', icon: Mail },
    { id: 'starred', label: 'Có gắn sao', icon: Star },
    { id: 'attachment', label: 'Có tệp đính kèm', icon: Paperclip },
  ]

  const currentCategoryObj = AI_CATEGORIES.find((c) => c.id === selectedCategory)
  const activeFilterTitle = selectedCategory
    ? currentCategoryObj
      ? currentCategoryObj.label
      : selectedCategory
    : activeFilter === 'unread'
    ? 'Thư chưa đọc'
    : activeFilter === 'starred'
    ? 'Thư gắn sao'
    : activeFilter === 'attachment'
    ? 'Thư có tệp đính kèm'
    : 'Hộp thư đến'

  // =========================================================================
  // VIEW MODE A: FULL-WIDTH READING STUDIO (WHEN AN EMAIL IS OPENED)
  // =========================================================================
  if (selectedEmailId) {
    return (
      <div className="inbox-reading-page-wrapper">
        <ReadingStudio
          messageId={selectedEmailId}
          accounts={accounts}
          onClose={() => handleSelectEmail(null)}
          onEmailUpdated={() => loadEmails()}
        />

        <style>{`
          .inbox-reading-page-wrapper {
            width: 100%;
            height: 100%;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            background-color: var(--bg-surface);
          }
        `}</style>
      </div>
    )
  }

  // =========================================================================
  // VIEW MODE B: FULL-WIDTH INBOX EMAIL FEED (GMAIL & LINEAR STYLE)
  // =========================================================================
  return (
    <div className="inbox-feed-page-wrapper">
      {/* Toast Notification */}
      {notification && (
        <div className={`inbox-toast inbox-toast--${notification.type}`}>
          <span>{notification.message}</span>
          <button type="button" onClick={() => setNotification(null)} className="inbox-toast-close">
            ✕
          </button>
        </div>
      )}

      {/* ─── TOP CONTROL BAR ──────────────────────────────────────────────── */}
      <div className="inbox-top-card">
        {/* Row 1: Title, Count, Sync, Compose */}
        <div className="inbox-title-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 className="inbox-main-title">{activeFilterTitle}</h1>
            <span className="inbox-count-pill">{totalEmails} thư</span>

            {selectedCategory && (
              <button
                type="button"
                onClick={() => handleSelectCategory(null)}
                className="inbox-clear-cat-btn"
                title="Bỏ lọc danh mục"
              >
                <X size={12} />
                <span>Xóa lọc</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={isSyncing}
              className="inbox-sync-btn"
              title="Đồng bộ ngay với Google Workspace"
            >
              <RotateCw size={13} style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
              <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsComposeModalOpen(true)}
              className="inbox-compose-btn"
            >
              <Plus size={14} strokeWidth={2.4} />
              <span>Soạn thư</span>
            </button>
          </div>
        </div>

        {/* Row 2: Status Filter Tabs & Search Bar */}
        <div className="inbox-filter-search-row">
          <div className="inbox-status-tabs">
            {folderItems.map((f) => {
              const active = activeFilter === f.id
              const Icon = f.icon
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setActiveFilter(f.id)
                    setPage(1)
                  }}
                  className={`inbox-tab-btn ${active ? 'inbox-tab-btn--active' : ''}`}
                >
                  <Icon size={13} />
                  <span>{f.label}</span>
                </button>
              )
            })}
          </div>

          <div className="inbox-search-box">
            <Search size={14} color="var(--text-dim)" />
            <input
              type="text"
              placeholder="Tìm theo người gửi, tiêu đề... (⌘K)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="inbox-search-input"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} className="inbox-clear-search-btn">
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Row 3: Horizontal AI Category Pills */}
        <div className="inbox-ai-chips-scroll">
          <span className="inbox-ai-chips-label">
            <Sparkles size={12} color="var(--accent-primary)" />
            <span>PHÂN LOẠI AI:</span>
          </span>

          <button
            type="button"
            onClick={() => handleSelectCategory(null)}
            className={`inbox-cat-chip ${!selectedCategory ? 'inbox-cat-chip--active' : ''}`}
          >
            Tất cả
          </button>

          {AI_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id
            const Icon = cat.icon
            const count = dashboardSummary?.category_breakdown?.[cat.id] || 0
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`inbox-cat-chip ${active ? 'inbox-cat-chip--active' : ''}`}
                style={{
                  borderColor: active ? cat.color : undefined,
                  color: active ? cat.color : undefined,
                  backgroundColor: active ? `${cat.color}15` : undefined,
                }}
              >
                <Icon size={12} color={active ? cat.color : 'inherit'} />
                <span>{cat.label}</span>
                {count > 0 && <span className="inbox-cat-chip-count">{count}</span>}
              </button>
            )
          })}
        </div>
      </div>

      {/* ─── FULL-WIDTH FLAT EMAIL LIST ───────────────────────────────────── */}
      <div className="inbox-list-card">
        <EmailList
          emails={emails}
          selectedEmailId={selectedEmailId}
          focusedEmailId={focusedEmailId}
          isLoading={isLoadingEmails}
          page={page}
          pageSize={pageSize}
          total={totalEmails}
          onPageChange={(p) => setPage(p)}
          onSelectEmail={handleSelectEmail}
          onToggleStar={handleToggleStar}
        />
      </div>

      {/* ─── DESKTOP KEYBOARD HELPER FOOTER ───────────────────────────────── */}
      <div className="inbox-keyboard-bar">
        <span>⌨️ Phím tắt:</span>
        <span>
          <kbd className="inbox-kbd">↑</kbd>/<kbd className="inbox-kbd">↓</kbd> hoặc <kbd className="inbox-kbd">J</kbd>/<kbd className="inbox-kbd">K</kbd> Chọn thư
        </span>
        <span className="inbox-bar-dot">•</span>
        <span>
          <kbd className="inbox-kbd">Enter</kbd> Đọc thư
        </span>
        <span className="inbox-bar-dot">•</span>
        <span>
          <kbd className="inbox-kbd">E</kbd> Đã đọc
        </span>
        <span className="inbox-bar-dot">•</span>
        <span>
          <kbd className="inbox-kbd">R</kbd> Soạn thư
        </span>
      </div>

      {/* ─── COMPOSE EMAIL MODAL ──────────────────────────────────────────── */}
      {isComposeModalOpen && (
        <div className="inbox-compose-backdrop">
          <div className="inbox-compose-modal">
            <div className="inbox-compose-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={16} color="var(--accent-primary)" />
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Soạn email mới với Trợ lý AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsComposeModalOpen(false)}
                className="inbox-compose-close-btn"
              >
                <X size={16} />
              </button>
            </div>

            <EmailComposer
              isInline={true}
              accounts={accounts}
              onDiscard={() => setIsComposeModalOpen(false)}
              onSent={() => {
                setIsComposeModalOpen(false)
                loadEmails()
              }}
            />
          </div>
        </div>
      )}

      {/* ─── CSS STYLES FOR THE FULL-WIDTH INBOX ────────────────────────────── */}
      <style>{`
        .inbox-feed-page-wrapper {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 16px 24px;
          max-width: 1280px;
          margin: 0 auto;
          width: 100%;
          height: 100%;
          box-sizing: border-box;
          overflow: hidden;
        }

        .inbox-toast {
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
          gap: 10px;
          box-shadow: var(--shadow-md);
        }
        .inbox-toast--success {
          background-color: var(--success-bg);
          color: var(--success);
          border: 1px solid var(--success-border);
        }
        .inbox-toast--danger {
          background-color: var(--danger-bg);
          color: var(--danger);
          border: 1px solid var(--danger-border);
        }
        .inbox-toast-close {
          background: transparent;
          border: none;
          color: inherit;
          cursor: pointer;
          padding: 0;
          font-size: 12px;
        }

        /* Top card */
        .inbox-top-card {
          background-color: var(--bg-surface);
          border: 1px solid var(--border-default);
          border-radius: 12px;
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          flex-shrink: 0;
        }

        .inbox-title-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }

        .inbox-main-title {
          font-size: 17px;
          font-weight: 700;
          color: var(--text-primary);
          margin: 0;
          letter-spacing: -0.01em;
        }

        .inbox-count-pill {
          font-size: 11.5px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
          background-color: var(--bg-surface-subtle);
          color: var(--text-muted);
          border: 1px solid var(--border-subtle);
        }

        .inbox-clear-cat-btn {
          background-color: var(--accent-subtle);
          color: var(--accent-primary);
          border: 1px solid var(--accent-glow);
          border-radius: 6px;
          padding: 2px 8px;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .inbox-sync-btn {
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
        .inbox-sync-btn:hover:not(:disabled) {
          background-color: var(--bg-surface-hover);
          border-color: var(--border-strong);
        }

        .inbox-compose-btn {
          padding: 6px 14px;
          border-radius: 8px;
          border: none;
          background-color: var(--accent-primary);
          color: #ffffff;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: background 0.12s ease;
        }
        .inbox-compose-btn:hover {
          background-color: var(--accent-hover);
        }

        .inbox-filter-search-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .inbox-status-tabs {
          display: flex;
          align-items: center;
          gap: 4px;
          overflow-x: auto;
        }

        .inbox-tab-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--text-secondary);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.12s ease;
          white-space: nowrap;
        }
        .inbox-tab-btn:hover {
          background-color: var(--bg-surface-hover);
          color: var(--text-primary);
        }
        .inbox-tab-btn--active {
          background-color: var(--accent-subtle) !important;
          color: var(--accent-primary) !important;
          font-weight: 600;
          border-color: var(--accent-glow) !important;
        }

        .inbox-search-box {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 5px 10px;
          border-radius: 8px;
          background-color: var(--bg-surface-subtle);
          border: 1px solid var(--border-default);
          width: 260px;
          transition: all 0.15s ease;
        }
        .inbox-search-box:focus-within {
          background-color: var(--bg-surface);
          border-color: var(--accent-primary);
          box-shadow: 0 0 0 2px var(--accent-glow);
          width: 300px;
        }

        .inbox-search-input {
          flex: 1;
          border: none;
          background: transparent;
          outline: none;
          font-size: 12px;
          color: var(--text-primary);
        }

        .inbox-clear-search-btn {
          background: transparent;
          border: none;
          color: var(--text-dim);
          cursor: pointer;
          padding: 0;
          display: flex;
          align-items: center;
        }

        /* Category Chips Horizontal Bar */
        .inbox-ai-chips-scroll {
          display: flex;
          align-items: center;
          gap: 6px;
          overflow-x: auto;
          padding-top: 4px;
          border-top: 1px solid var(--border-subtle);
        }

        .inbox-ai-chips-label {
          font-size: 11px;
          font-weight: 700;
          color: var(--text-dim);
          letter-spacing: 0.04em;
          display: flex;
          align-items: center;
          gap: 5px;
          flex-shrink: 0;
          margin-right: 2px;
        }

        .inbox-cat-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 3px 9px;
          border-radius: 6px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-surface);
          color: var(--text-secondary);
          font-size: 11.5px;
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.12s ease;
        }
        .inbox-cat-chip:hover {
          background-color: var(--bg-surface-hover);
          color: var(--text-primary);
        }
        .inbox-cat-chip--active {
          border-color: var(--accent-primary) !important;
          background-color: var(--accent-subtle) !important;
          color: var(--accent-primary) !important;
          font-weight: 600;
        }

        .inbox-cat-chip-count {
          font-size: 10px;
          font-weight: 700;
          padding: 0 5px;
          border-radius: 999px;
          background: rgba(0, 0, 0, 0.08);
        }

        /* List container card */
        .inbox-list-card {
          flex: 1;
          background-color: var(--bg-surface);
          border: 1px solid var(--border-default);
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          display: flex;
          flex-direction: column;
          min-height: 0;
        }

        /* Bottom keyboard helper */
        .inbox-keyboard-bar {
          display: flex;
          align-items: center;
          justifyContent: center;
          gap: 8px;
          padding: 6px 14px;
          background-color: var(--bg-surface);
          border: 1px solid var(--border-default);
          border-radius: 8px;
          font-size: 11.5px;
          color: var(--text-muted);
          flex-shrink: 0;
        }

        .inbox-kbd {
          padding: 1px 5px;
          border-radius: 4px;
          background-color: var(--bg-surface-subtle);
          border: 1px solid var(--border-default);
          font-size: 10.5px;
          font-family: monospace;
          color: var(--text-secondary);
        }

        .inbox-bar-dot {
          color: var(--border-strong);
        }

        /* Compose modal */
        .inbox-compose-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background-color: rgba(15, 23, 42, 0.55);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .inbox-compose-modal {
          width: 100%;
          max-width: 780px;
          max-height: 90vh;
          overflow-y: auto;
          border-radius: 12px;
          background-color: var(--bg-surface);
          border: 1px solid var(--border-default);
          box-shadow: var(--shadow-xl);
          display: flex;
          flex-direction: column;
        }

        .inbox-compose-header {
          padding: 12px 18px;
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
          background-color: var(--bg-surface-elevated);
        }

        .inbox-compose-close-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          display: flex;
          align-items: center;
        }

        @media (max-width: 768px) {
          .inbox-feed-page-wrapper {
            padding: 10px;
            gap: 8px;
          }
          .inbox-search-box {
            width: 100%;
          }
          .inbox-search-box:focus-within {
            width: 100%;
          }
          .inbox-keyboard-bar {
            display: none;
          }
        }
      `}</style>
    </div>
  )
}
