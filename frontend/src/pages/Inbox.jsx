import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Inbox as InboxIcon,
  Mail,
  Star,
  Paperclip,
  RotateCw,
  Zap,
  CheckSquare,
  Clock,
  Sparkles,
  ExternalLink,
  Plus,
  Search,
  X,
  Filter,
  Calendar,
  CreditCard,
  ShieldCheck,
  MessageSquare,
  Megaphone,
  Trash2,
  Tag,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { emailService } from '../services/emailService'
import { syncService } from '../services/syncService'
import { connectedAccountService } from '../services/connectedAccountService'
import { analysisService } from '../services/analysisService'
import EmailList from '../components/EmailList'
import ReadingStudio from '../components/ReadingStudio'
import AccountFilter from '../components/AccountFilter'
import SyncStatus from '../components/SyncStatus'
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

  // Selected Email for Reading Studio (Column 3)
  const [selectedEmailId, setSelectedEmailId] = useState(() => {
    const fromUrl = searchParams.get('selected') || searchParams.get('id')
    return fromUrl ? parseInt(fromUrl, 10) : null
  })

  // Loading & Sync states
  const [isLoadingEmails, setIsLoadingEmails] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncStatusData, setSyncStatusData] = useState(null)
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

  // Load sync status for selected account
  const loadSyncStatus = useCallback(async (accId) => {
    if (!accId) {
      setSyncStatusData(null)
      return
    }
    try {
      const status = await syncService.getSyncStatus(accId)
      setSyncStatusData(status)
    } catch {
      setSyncStatusData(null)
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
      setEmails(res.items || [])
      setTotalEmails(res.total || 0)

      // If user hasn't selected an email yet and we are on desktop with emails available, select first email
      if (res.items?.length > 0 && selectedEmailId === null && window.innerWidth >= 1200) {
        // Auto-select first email for executive flow
        handleSelectEmail(res.items[0].id)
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

  useEffect(() => {
    if (selectedAccountId) {
      loadSyncStatus(selectedAccountId)
    } else {
      setSyncStatusData(null)
    }
  }, [selectedAccountId, loadSyncStatus])

  // Handle manual sync
  const handleSyncNow = async () => {
    const targetAccounts = selectedAccountId
      ? accounts.filter((a) => a.id === selectedAccountId)
      : accounts.filter((a) => a.sync_enabled && a.connection_status === 'connected')

    if (targetAccounts.length === 0) {
      setNotification({
        type: 'danger',
        message: 'Không tìm thấy tài khoản hoạt động nào để đồng bộ.',
      })
      return
    }

    setIsSyncing(true)
    setNotification(null)

    try {
      let totalSynced = 0
      let errorAccounts = []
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
          errorAccounts.push(acc.email_address)
        }
      }

      if (errorAccounts.length === targetAccounts.length && targetAccounts.length > 0) {
        setNotification({
          type: 'danger',
          message: 'Không thể đồng bộ hộp thư. Vui lòng kiểm tra lại kết nối.',
        })
      } else {
        setNotification({
          type: 'success',
          message: `Đồng bộ & AI phân tích thành công! Đã xử lý ${totalSynced} thư qua ${targetAccounts.length - errorAccounts.length} tài khoản.`,
        })
      }

      await loadEmails()
      if (selectedAccountId) {
        await loadSyncStatus(selectedAccountId)
      }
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

  const folderItems = [
    { id: 'all', label: 'Tất cả thư', icon: InboxIcon },
    { id: 'unread', label: 'Chưa đọc', icon: Mail },
    { id: 'starred', label: 'Có gắn sao', icon: Star },
    { id: 'attachment', label: 'Có tệp đính kèm', icon: Paperclip },
  ]

  const currentCategoryObj = AI_CATEGORIES.find((c) => c.id === selectedCategory)
  const activeFilterTitle = selectedCategory
    ? (currentCategoryObj ? `${currentCategoryObj.label}` : selectedCategory)
    : activeFilter === 'unread'
    ? 'Thư chưa đọc'
    : activeFilter === 'starred'
    ? 'Thư gắn sao'
    : activeFilter === 'attachment'
    ? 'Thư có tệp đính kèm'
    : 'Hộp thư đến'

  return (
    <div
      style={{
        display: 'flex',
        flex: 1,
        height: '100%',
        width: '100%',
        overflow: 'hidden',
        padding: '4px 16px 14px 16px',
        gap: '12px',
        boxSizing: 'border-box',
      }}
    >
      {/* =========================================================================
          COLUMN 1: NAVIGATOR (Apple Glass Floating Card ~220px)
          ========================================================================= */}
      <aside
        style={{
          width: '220px',
          backgroundColor: 'var(--glass-surface)',
          backdropFilter: 'blur(24px) saturate(190%)',
          WebkitBackdropFilter: 'blur(24px) saturate(190%)',
          border: '1px solid var(--glass-border)',
          borderRadius: '16px',
          boxShadow: 'var(--glass-shadow)',
          display: 'flex',
          flexDirection: 'column',
          padding: '14px 10px',
          gap: '12px',
          overflowY: 'auto',
          flexShrink: 0,
        }}
      >
        {/* Sync Button Pill */}
        <div>
          <button
            type="button"
            disabled={isSyncing}
            onClick={handleSyncNow}
            style={{
              width: '100%',
              padding: '8px 12px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--border-default)',
              backgroundColor: isSyncing ? 'var(--bg-surface-subtle)' : 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              cursor: isSyncing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              boxShadow: 'var(--shadow-xs)',
              transition: 'all var(--transition-fast)',
            }}
            onMouseEnter={(e) => {
              if (!isSyncing) e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
            }}
            onMouseLeave={(e) => {
              if (!isSyncing) e.currentTarget.style.backgroundColor = 'var(--bg-surface)'
            }}
          >
            <RotateCw size={13} className={isSyncing ? 'spin-animation' : ''} style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
            <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ hộp thư'}</span>
          </button>
        </div>

        {/* Folders & Views */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span
            style={{
              fontSize: '10.5px',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--text-dim)',
              fontWeight: 700,
              padding: '4px 10px',
            }}
          >
            Hộp thư
          </span>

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
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-full)',
                  background: active ? 'var(--accent-subtle)' : 'transparent',
                  border: active ? '1px solid var(--border-subtle)' : '1px solid transparent',
                  color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: '12.5px',
                  textAlign: 'left',
                  fontWeight: active ? 600 : 500,
                  transition: 'all var(--transition-fast)',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
                    e.currentTarget.style.color = 'var(--text-primary)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    e.currentTarget.style.backgroundColor = 'transparent'
                    e.currentTarget.style.color = 'var(--text-secondary)'
                  }
                }}
              >
                <Icon size={14} strokeWidth={active ? 2.2 : 1.8} />
                <span>{f.label}</span>
              </button>
            )
          })}
        </div>

        {/* AI Category Filtering */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 10px' }}>
            <span
              style={{
                fontSize: '10.5px',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--text-dim)',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Sparkles size={11} color="var(--accent-primary)" />
              Phân loại AI
            </span>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => handleSelectCategory(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent-primary)',
                  fontSize: '10.5px',
                  cursor: 'pointer',
                  padding: 0,
                  fontWeight: 600,
                }}
              >
                Xóa lọc
              </button>
            )}
          </div>

          {AI_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id
            const Icon = cat.icon
            const count = dashboardSummary?.category_breakdown?.[cat.id] || 0
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-full)',
                  background: active ? `${cat.color}15` : 'transparent',
                  border: active ? `1px solid ${cat.color}45` : '1px solid transparent',
                  color: active ? cat.color : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '12px',
                  textAlign: 'left',
                  fontWeight: active ? 600 : 500,
                  transition: 'all var(--transition-fast)',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
                    e.currentTarget.style.color = 'var(--text-primary)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    e.currentTarget.style.backgroundColor = 'transparent'
                    e.currentTarget.style.color = 'var(--text-muted)'
                  }
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <Icon size={13} color={active ? cat.color : 'inherit'} strokeWidth={active ? 2.2 : 1.8} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {cat.label}
                  </span>
                </span>
                {count > 0 && (
                  <span
                    style={{
                      fontSize: '10px',
                      backgroundColor: active ? cat.color : 'var(--bg-surface-subtle)',
                      color: active ? '#ffffff' : 'var(--text-dim)',
                      padding: '1px 6px',
                      borderRadius: 'var(--radius-full)',
                      fontWeight: 600,
                    }}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Account Filtering */}
        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
          <AccountFilter
            accounts={accounts}
            selectedAccountId={selectedAccountId}
            onSelectAccount={(accId) => {
              setSelectedAccountId(accId)
              setPage(1)
            }}
          />
        </div>
      </aside>

      {/* =========================================================================
          COLUMN 2: EMAIL FEED (Apple Glass Floating Card ~380px)
          ========================================================================= */}
      <section
        style={{
          width: '380px',
          minWidth: '320px',
          maxWidth: '430px',
          backgroundColor: 'var(--glass-surface)',
          backdropFilter: 'blur(24px) saturate(190%)',
          WebkitBackdropFilter: 'blur(24px) saturate(190%)',
          border: '1px solid var(--glass-border)',
          borderRadius: '16px',
          boxShadow: 'var(--glass-shadow)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {/* Stream Header */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--glass-border-subtle)',
            backgroundColor: 'var(--glass-surface-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {/* Title & Count & Refresh */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {activeFilterTitle}
              </h2>
              <span
                style={{
                  fontSize: '11px',
                  backgroundColor: 'var(--bg-surface-subtle)',
                  color: 'var(--text-muted)',
                  padding: '1px 6px',
                  borderRadius: 'var(--radius-pill)',
                  fontWeight: 500,
                }}
              >
                {totalEmails}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={loadEmails}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-dim)',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                }}
                title="Làm mới danh sách"
              >
                <RotateCw size={13} />
              </button>
            </div>
          </div>

          {/* Quick Search Input */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 10px',
              borderRadius: 'var(--radius-xs)',
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Search size={13} color="var(--text-dim)" />
            <input
              type="text"
              placeholder="Tìm theo người gửi, tiêu đề..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                flex: 1,
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '12px',
                color: 'var(--text-primary)',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: 0 }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Active Category Filter Chip */}
          {selectedCategory && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '5px 10px',
                borderRadius: 'var(--radius-xs)',
                backgroundColor: `${currentCategoryObj?.color || 'var(--accent-primary)'}14`,
                border: `1px solid ${currentCategoryObj?.color || 'var(--accent-primary)'}35`,
                fontSize: '11.5px',
                color: currentCategoryObj?.color || 'var(--accent-primary)',
                fontWeight: 600,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Tag size={12} />
                <span>Đang lọc: {currentCategoryObj?.label || selectedCategory}</span>
              </div>
              <button
                type="button"
                onClick={() => handleSelectCategory(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontSize: '11px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px',
                  fontWeight: 600,
                  padding: 0,
                  opacity: 0.85,
                }}
                title="Bỏ lọc danh mục"
              >
                <X size={12} /> Bỏ lọc
              </button>
            </div>
          )}
        </div>

        {/* Notification Banner */}
        {notification && (
          <div
            style={{
              padding: '6px 12px',
              backgroundColor: notification.type === 'success' ? 'var(--success-subtle)' : 'var(--danger-subtle)',
              color: notification.type === 'success' ? 'var(--success)' : 'var(--danger)',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <span>{notification.message}</span>
            <button
              type="button"
              onClick={() => setNotification(null)}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '12px' }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Email Cards Stream */}
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <EmailList
            emails={emails}
            selectedEmailId={selectedEmailId}
            isLoading={isLoadingEmails}
            page={page}
            pageSize={pageSize}
            total={totalEmails}
            onPageChange={(newPage) => setPage(newPage)}
            onSelectEmail={handleSelectEmail}
          />
        </div>
      </section>

      {/* =========================================================================
          COLUMN 3: EXECUTIVE READING STUDIO (Apple Glass Floating Card, flex: 1)
          ========================================================================= */}
      <main
        style={{
          flex: 1,
          height: '100%',
          overflow: 'hidden',
          backgroundColor: 'var(--glass-surface)',
          backdropFilter: 'blur(24px) saturate(190%)',
          WebkitBackdropFilter: 'blur(24px) saturate(190%)',
          border: '1px solid var(--glass-border)',
          borderRadius: '16px',
          boxShadow: 'var(--glass-shadow)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <ReadingStudio
          messageId={selectedEmailId}
          accounts={accounts}
          onClose={() => handleSelectEmail(null)}
          onEmailUpdated={() => loadEmails()}
        />
      </main>

      {/* =========================================================================
          COMPOSE EMAIL MODAL (When clicking "Soạn thư mới")
          ========================================================================= */}
      {isComposeModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '780px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              boxShadow: 'var(--shadow-xl)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: 'var(--bg-surface-elevated)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={16} color="var(--accent-primary)" />
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Soạn email mới với Trợ lý AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsComposeModalOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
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
                alert('Email đã được gửi thành công!')
                loadEmails()
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
