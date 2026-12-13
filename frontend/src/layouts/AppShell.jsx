import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import {
  Inbox,
  FileText,
  CheckSquare,
  Clock,
  Sparkles,
  Mail,
  User,
  Plus,
  Search,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  MessageSquare,
  Calendar,
  CreditCard,
  Cpu,
  Layers,
  Settings,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import { analysisService } from '../services/analysisService'
import { betaService } from '../services/betaService'

export default function AppShell({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout, betaStatus: authBetaStatus, aiProcessingEnabled } = useAuth()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [aiCategoriesOpen, setAiCategoriesOpen] = useState(true)
  const [summary, setSummary] = useState(null)
  const [fetchedBetaStatus, setFetchedBetaStatus] = useState(null)
  const betaStatus = authBetaStatus || fetchedBetaStatus

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false)
    setUserDropdownOpen(false)
  }, [location.pathname])

  // Load summary for sidebar badge counts
  useEffect(() => {
    analysisService.getDashboardSummary()
      .then((data) => setSummary(data))
      .catch(() => {})
  }, [location.pathname])

  useEffect(() => {
    if (authBetaStatus) return
    betaService.getConsentStatus()
      .then(setFetchedBetaStatus)
      .catch((error) => console.error('Failed to load Private Beta status:', error))
  }, [authBetaStatus])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/inbox?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  // Primary Navigation Items
  const primaryNavItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/inbox', label: 'Hộp thư', icon: Inbox, count: summary?.unread_emails },
    { path: '/drafts', label: 'Bản nháp', icon: FileText },
    { path: '/actions', label: 'Việc cần làm', icon: CheckSquare, count: summary?.pending_actions },
    { path: '/deadlines', label: 'Deadline', icon: Clock, count: summary?.upcoming_deadlines },
  ]

  // AI Smart Categories
  const breakdown = summary?.category_breakdown || {}
  const aiCategories = [
    { key: 'APPROVAL', label: 'Cần phê duyệt', icon: ShieldCheck, badgeClass: 'sidebar-cat-badge-approval', count: breakdown['APPROVAL'] || 0 },
    { key: 'NEED_REPLY', label: 'Cần phản hồi', icon: MessageSquare, badgeClass: 'sidebar-cat-badge-reply', count: summary?.need_reply_count ?? breakdown['NEED_REPLY'] ?? 0 },
    { key: 'TASK', label: 'Dự án & Báo cáo', icon: CheckSquare, badgeClass: 'sidebar-cat-badge-task', count: breakdown['TASK'] || 0 },
    { key: 'MEETING', label: 'Lịch họp', icon: Calendar, badgeClass: 'sidebar-cat-badge-meeting', count: breakdown['MEETING'] || 0 },
    { key: 'NOTIFICATION', label: 'Biên lai & Thông báo', icon: CreditCard, badgeClass: 'sidebar-cat-badge-neutral', count: breakdown['NOTIFICATION'] || 0 },
  ]

  const isNavActive = (path) => {
    if (path === '/inbox') {
      return (location.pathname === '/inbox' || location.pathname.startsWith('/emails')) && !location.search.includes('category=')
    }
    if (path === '/settings/accounts') {
      return location.pathname === '/settings/accounts' || location.pathname === '/accounts'
    }
    return location.pathname === path
  }

  const isCategoryActive = (key) => {
    return location.pathname === '/inbox' && location.search.includes(`category=${key}`)
  }

  return (
    <div className="app-layout-root">

      {/* =========================================================================
          1. PERMANENT LEFT SIDEBAR (Width: 230px, Fixed Desktop Workspace)
          ========================================================================= */}
      <aside className={`app-sidebar ${mobileMenuOpen ? 'app-sidebar--open' : ''}`}>
        {/* Top: Logo & Close button for mobile */}
        <div className="sidebar-header">
          <div
            onClick={() => navigate('/dashboard')}
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <Logo collapsed={false} size="md" />
          </div>

          <button
            type="button"
            className="mobile-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Đóng menu"
          >
            <X size={18} />
          </button>
        </div>

        {betaStatus?.consent_required && (
          <div className="beta-environment-banner" role="status">
            <span className="beta-status-badge">PRIVATE BETA</span>
            <span>AI: {betaStatus.disclosure.ai_provider}</span>
          </div>
        )}

        {/* Primary Action Button: "+ Soạn thư" */}
        <div style={{ padding: '0 12px 10px' }}>
          <button
            type="button"
            onClick={() => {
              navigate('/compose')
              setMobileMenuOpen(false)
            }}
            className="sidebar-compose-btn"
          >
            <Plus size={16} strokeWidth={2.6} />
            <span>Soạn thư</span>
          </button>
        </div>

        {/* Middle Scrollable Navigation */}
        <div className="sidebar-nav-scroll">
          {/* Main Workspace Navigation */}
          <div className="sidebar-nav-section">
            <div className="sidebar-section-title">HỆ THỐNG</div>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {primaryNavItems.map((item) => {
                const active = isNavActive(item.path)
                const Icon = item.icon
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      navigate(item.path)
                      setMobileMenuOpen(false)
                    }}
                    className={`sidebar-nav-item ${active ? 'sidebar-nav-item--active' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                      <Icon size={16} strokeWidth={active ? 2.2 : 1.8} />
                      <span>{item.label}</span>
                    </div>

                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className={`sidebar-count-badge ${active ? 'sidebar-count-badge--active' : ''}`}>
                        {item.count}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* AI Smart Categorization Accordion */}
          <div className="sidebar-nav-section" style={{ marginTop: '12px' }}>
            <div
              className="sidebar-section-title sidebar-accordion-header"
              onClick={() => setAiCategoriesOpen(!aiCategoriesOpen)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Layers size={12} color="var(--accent-primary)" />
                <span>PHÂN LOẠI AI</span>
              </div>
              <ChevronDown
                size={13}
                style={{
                  transform: aiCategoriesOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
                  transition: 'transform 0.15s ease',
                }}
              />
            </div>

            {aiCategoriesOpen && (
              <nav style={{ display: 'flex', flexDirection: 'column', gap: '1px', marginTop: '4px' }}>
                {aiCategories.map((cat) => {
                  const active = isCategoryActive(cat.key)
                  const Icon = cat.icon
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => {
                        navigate(`/inbox?category=${cat.key}`)
                        setMobileMenuOpen(false)
                      }}
                      className={`sidebar-nav-item sidebar-cat-item ${active ? 'sidebar-nav-item--active' : ''}`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1, marginRight: '6px' }}>
                        <span className={`sidebar-cat-dot ${cat.badgeClass}`}>
                          <Icon size={12} />
                        </span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '12px' }}>
                          {cat.label}
                        </span>
                      </div>

                      {cat.count > 0 && (
                        <span className={`sidebar-count-badge ${active ? 'sidebar-count-badge--active' : ''}`}>
                          {cat.count}
                        </span>
                      )}
                    </button>
                  )
                })}
              </nav>
            )}
          </div>
        </div>

        {/* Bottom Sidebar: AI Personas, Account, Ollama status & DarkMode */}
        <div className="sidebar-footer">
          {/* Secondary links */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginBottom: '8px' }}>
            <button
              type="button"
              onClick={() => { navigate('/personas'); setMobileMenuOpen(false) }}
              className={`sidebar-nav-item ${location.pathname === '/personas' ? 'sidebar-nav-item--active' : ''}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <Sparkles size={15} color="#8b5cf6" />
                <span>AI Personas</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => { navigate('/settings/accounts'); setMobileMenuOpen(false) }}
              className={`sidebar-nav-item ${isNavActive('/settings/accounts') ? 'sidebar-nav-item--active' : ''}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <Mail size={15} />
                <span>Tài khoản kết nối</span>
              </div>
            </button>
          </nav>

          <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '4px 0 8px' }} />

          {/* Runtime AI Engine Status pill */}
          {(() => {
            const disclosure = betaStatus?.disclosure || {}
            const aiProvider = disclosure.ai_provider || 'unavailable'
            const aiModel = disclosure.ai_model
            const isOllama = aiProvider === 'ollama'
            const isMock = aiProvider === 'mock'
            const isDisabled = aiProvider === 'disabled' || aiProvider === 'unavailable'
            const engineLabel = isOllama
              ? 'Ollama hosted (configured)'
              : isMock
              ? 'Mock (development only)'
              : 'AI unavailable'
            const engineBadge = isOllama ? (aiModel || 'ollama') : isMock ? 'dev' : 'disabled'
            return (
              <div
                className="sidebar-ollama-pill"
                title={
                  disclosure.ai_status === 'configured_not_health_checked'
                    ? 'AI được cấu hình nhưng chưa kiểm chứng runtime.'
                    : 'AI không khả dụng trong môi trường này.'
                }
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      className="sidebar-status-dot"
                      style={{
                        backgroundColor: aiProcessingEnabled ? '#10b981' : '#f59e0b',
                        boxShadow: aiProcessingEnabled ? '0 0 6px #10b981' : '0 0 6px #f59e0b',
                      }}
                    />
                    <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {engineLabel}
                    </span>
                  </div>
                  <span className="sidebar-model-badge">
                    {engineBadge}
                  </span>
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-dim)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldCheck size={11} color={aiProcessingEnabled ? 'var(--success)' : 'var(--warning)'} />
                  <span>
                    {aiProcessingEnabled
                      ? (isOllama ? 'AI BẬT • Hosted' : 'AI BẬT • Development')
                      : isDisabled
                      ? 'AI chưa khả dụng'
                      : 'AI đang TẮT (Opt-in)'}
                  </span>
                </div>
              </div>
            )
          })()}
        </div>
      </aside>

      {/* Mobile Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* =========================================================================
          2. RIGHT MAIN CONTAINER (Topbar + Viewport Workspace)
          ========================================================================= */}
      <div className="app-main-column">
        {/* Crisp Slim Topbar (Height ~48px) */}
        <header className="app-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Mobile hamburger button */}
            <button
              type="button"
              className="topbar-hamburger-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu"
            >
              <Menu size={18} />
            </button>

            {/* Current Workspace Page indicator */}
            <div className="topbar-page-title">
              MailPulse Workspace
            </div>
          </div>

          {/* Center Search Bar */}
          <form onSubmit={handleSearchSubmit} className="topbar-search-form">
            <Search size={14} color="var(--text-dim)" />
            <input
              type="text"
              placeholder="Tìm kiếm thư, người gửi, deadline... (⌘K)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="topbar-search-input"
            />
          </form>

          {/* Right Controls: Theme Toggle & User Avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ThemeToggle />

            {/* User Profile Dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="topbar-user-btn"
              >
                <div className="topbar-avatar">
                  {(user?.full_name || user?.email || 'U')[0].toUpperCase()}
                </div>
                <span className="topbar-user-name">
                  {user?.full_name || user?.email?.split('@')[0]}
                </span>
                <ChevronDown size={12} color="var(--text-dim)" />
              </button>

              {userDropdownOpen && (
                <div className="topbar-dropdown-menu">
                  <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {user?.full_name || 'Khánh'}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {user?.email || 'khanh@vku.udn.vn'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => { setUserDropdownOpen(false); navigate('/profile') }}
                    className="topbar-dropdown-item"
                  >
                    <User size={14} />
                    <span>Hồ sơ cá nhân</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setUserDropdownOpen(false); navigate('/settings/accounts') }}
                    className="topbar-dropdown-item"
                  >
                    <Settings size={14} />
                    <span>Cài đặt & Tài khoản</span>
                  </button>

                  <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '4px 0' }} />

                  <button
                    type="button"
                    onClick={logout}
                    className="topbar-dropdown-item"
                    style={{ color: 'var(--danger)' }}
                  >
                    <LogOut size={14} />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Viewport Workspace */}
        <main className="app-workspace-content">
          {children || <Outlet />}
        </main>
      </div>

      {/* ─── STYLES FOR THE OFFICE SIDEBAR & SLIM TOPBAR ────────────────────── */}
      <style>{`
        .app-layout-root {
          display: flex;
          height: 100vh;
          width: 100vw;
          overflow: hidden;
          background-color: var(--bg-app);
          color: var(--text-primary);
        }

        /* ── Left Sidebar (230px) ────────────────────────────────────────── */
        .app-sidebar {
          width: 230px;
          height: 100vh;
          --text-primary: #f6f5ef;
          --text-secondary: #e2e9df;
          --text-muted: #c5d0c4;
          --text-dim: #b8c8ae;
          --bg-surface: transparent;
          --bg-surface-hover: rgba(255, 255, 255, 0.1);
          --bg-surface-subtle: rgba(255, 255, 255, 0.1);
          --accent-primary: #f6f5ef;
          --accent-hover: #ffffff;
          --accent-subtle: rgba(255, 255, 255, 0.15);
          --accent-text-subtle: #f6f5ef;
          --accent-glow: rgba(255, 255, 255, 0.15);
          --border-subtle: rgba(255, 255, 255, 0.12);
          --border-default: rgba(255, 255, 255, 0.18);
          background: linear-gradient(180deg, #294b36 0%, #243e2e 100%);
          border-right: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
          box-shadow: 1px 0 3px rgba(15, 23, 42, 0.02);
          z-index: 90;
          transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .sidebar-header {
          height: 48px;
          padding: 0 16px;
          display: flex;
          align-items: center;
          justifyContent: space-between;
          flex-shrink: 0;
        }

        .mobile-close-btn {
          display: none;
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 4px;
        }

        .sidebar-compose-btn {
          width: 100%;
          padding: 8px 14px;
          border-radius: 8px;
          border: none;
          background: #f7f5ef;
          color: #294b36;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justifyContent: center;
          gap: 6px;
          box-shadow: 0 2px 6px rgba(15, 30, 20, 0.16);
          transition: all 0.15s ease;
        }
        .sidebar-compose-btn:hover {
          background: #ffffff;
          box-shadow: 0 4px 10px rgba(15, 30, 20, 0.2);
        }

        .sidebar-nav-scroll {
          flex: 1;
          overflow-y: auto;
          padding: 0 8px;
          display: flex;
          flex-direction: column;
        }

        .sidebar-nav-section {
          display: flex;
          flex-direction: column;
        }

        .sidebar-section-title {
          font-size: 10.5px;
          font-weight: 700;
          color: var(--text-dim);
          letter-spacing: 0.04em;
          padding: 6px 8px;
        }

        .sidebar-accordion-header {
          display: flex;
          align-items: center;
          justifyContent: space-between;
          cursor: pointer;
          user-select: none;
        }
        .sidebar-accordion-header:hover {
          color: var(--text-secondary);
        }

        .sidebar-nav-item {
          width: 100%;
          display: flex;
          align-items: center;
          justifyContent: space-between;
          gap: 8px;
          padding: 7px 10px;
          border-radius: 6px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
          box-sizing: border-box;
          transition: all 0.12s ease;
        }
        .sidebar-nav-item:hover {
          background-color: var(--bg-surface-hover);
          color: var(--text-primary);
        }
        .sidebar-nav-item--active {
          background-color: rgba(255, 255, 255, 0.16) !important;
          color: #ffffff !important;
          font-weight: 600;
        }

        .sidebar-count-badge {
          margin-left: auto;
          flex-shrink: 0;
          min-width: 18px;
          text-align: center;
          font-size: 11px;
          font-weight: 600;
          padding: 1px 6px;
          border-radius: 999px;
          background-color: var(--bg-surface-subtle);
          color: var(--text-muted);
        }
        .sidebar-count-badge--active {
          background-color: rgba(255, 255, 255, 0.2);
          color: #ffffff;
        }

        .sidebar-cat-dot {
          display: inline-flex;
          align-items: center;
          justifyContent: center;
          width: 18px;
          height: 18px;
          border-radius: 5px;
          flex-shrink: 0;
        }
        .sidebar-cat-badge-approval { background: var(--badge-approval-bg); color: var(--badge-approval-text); }
        .sidebar-cat-badge-reply { background: var(--badge-reply-bg); color: var(--badge-reply-text); }
        .sidebar-cat-badge-task { background: var(--badge-task-bg); color: var(--badge-task-text); }
        .sidebar-cat-badge-meeting { background: var(--badge-meeting-bg); color: var(--badge-meeting-text); }
        .sidebar-cat-badge-neutral { background: var(--badge-neutral-bg); color: var(--badge-neutral-text); }

        .sidebar-footer {
          padding: 10px 12px;
          border-top: 1px solid var(--border-subtle);
          background-color: var(--bg-surface);
          flex-shrink: 0;
        }

        .sidebar-ollama-pill {
          padding: 8px 10px;
          border-radius: 8px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-surface-subtle);
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .sidebar-model-badge {
          font-size: 10px;
          font-weight: 600;
          color: var(--accent-primary);
          background-color: var(--accent-subtle);
          padding: 1px 6px;
          border-radius: 4px;
        }

        .sidebar-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: #10b981;
          box-shadow: 0 0 6px #10b981;
        }

        /* ── Right Content Column ────────────────────────────────────────── */
        .app-main-column {
          flex: 1;
          display: flex;
          flex-direction: column;
          height: 100vh;
          overflow: hidden;
          min-width: 0;
        }

        .app-topbar {
          height: 48px;
          background-color: var(--bg-surface);
          border-bottom: 1px solid var(--border-subtle);
          padding: 0 20px;
          display: flex;
          align-items: center;
          justifyContent: space-between;
          flex-shrink: 0;
          z-index: 80;
        }

        .topbar-page-title {
          font-size: 13px;
          font-weight: 600;
          color: var(--text-muted);
        }

        .topbar-hamburger-btn {
          display: none;
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 4px;
        }

        .topbar-search-form {
          width: 320px;
          height: 32px;
          background-color: var(--bg-surface-subtle);
          border: 1px solid var(--border-subtle);
          border-radius: 8px;
          display: flex;
          align-items: center;
          padding: 0 10px;
          gap: 8px;
          transition: all 0.15s ease;
        }
        .topbar-search-form:focus-within {
          background-color: var(--bg-surface);
          border-color: var(--accent-primary);
          box-shadow: 0 0 0 2px var(--accent-glow);
        }

        .topbar-search-input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          font-size: 12.5px;
          color: var(--text-primary);
        }

        .topbar-user-btn {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 3px 8px 3px 3px;
          border-radius: 20px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-surface);
          cursor: pointer;
          transition: background 0.12s ease;
        }
        .topbar-user-btn:hover {
          background-color: var(--bg-surface-hover);
        }

        .topbar-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-hover) 100%);
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .topbar-user-name {
          font-size: 12px;
          font-weight: 600;
          color: var(--text-primary);
          max-width: 90px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .topbar-dropdown-menu {
          position: absolute;
          top: calc(100% + 6px);
          right: 0;
          width: 190px;
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 8px;
          box-shadow: var(--shadow-md);
          display: flex;
          flex-direction: column;
          padding: 4px;
          z-index: 100;
          animation: fadeIn 0.15s ease;
        }

        .topbar-dropdown-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 7px 10px;
          border-radius: 6px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
          transition: background 0.1s ease;
        }
        .topbar-dropdown-item:hover {
          background-color: var(--bg-surface-hover);
          color: var(--text-primary);
        }

        .app-workspace-content {
          flex: 1;
          overflow-y: auto;
          background-color: var(--bg-app);
          min-height: 0;
          position: relative;
        }

        /* ── Responsive Mobile Drawer ────────────────────────────────────── */
        @media (max-width: 900px) {
          .app-sidebar {
            position: fixed;
            top: 0;
            left: 0;
            height: 100vh;
            transform: translateX(-100%);
            box-shadow: 4px 0 20px rgba(0, 0, 0, 0.15);
          }
          .app-sidebar--open {
            transform: translateX(0);
          }
          .mobile-close-btn {
            display: block;
          }
          .topbar-hamburger-btn {
            display: flex;
          }
          .topbar-search-form {
            width: 180px;
          }
          .topbar-page-title {
            display: none;
          }
          .mobile-backdrop {
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: rgba(15, 23, 42, 0.4);
            backdrop-filter: blur(2px);
            z-index: 85;
          }
        }
      `}</style>
    </div>
  )
}
