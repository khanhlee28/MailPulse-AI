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
  PenSquare,
  Search,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  ChevronDown,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'

export default function AppShell({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)

  // Close dropdowns on route change
  useEffect(() => {
    setMobileMenuOpen(false)
    setUserDropdownOpen(false)
  }, [location.pathname])

  // Global search handler
  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/inbox?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  // Navigation Items
  const navItems = [
    { path: '/inbox', label: 'Hộp thư', icon: Inbox },
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/drafts', label: 'Bản nháp', icon: FileText },
    { path: '/actions', label: 'Việc cần làm', icon: CheckSquare },
    { path: '/deadlines', label: 'Hạn chót', icon: Clock },
    { path: '/personas', label: 'AI Personas', icon: Sparkles },
    { path: '/settings/accounts', label: 'Tài khoản', icon: Mail },
  ]

  const isNavActive = (path) => {
    if (path === '/inbox') {
      return location.pathname === '/inbox' || location.pathname.startsWith('/emails')
    }
    if (path === '/settings/accounts') {
      return location.pathname === '/settings/accounts' || location.pathname === '/accounts'
    }
    return location.pathname === path
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        width: '100vw',
        overflow: 'hidden',
        background: 'var(--bg-app-ambient)',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
      }}
    >
      {/* =========================================================================
          APPLE FLOATING GLASS ISLAND NAVIGATION BAR
          ========================================================================= */}
      <header
        style={{
          margin: '10px 16px 6px',
          height: '56px',
          backgroundColor: 'var(--glass-surface)',
          backdropFilter: 'blur(24px) saturate(190%)',
          WebkitBackdropFilter: 'blur(24px) saturate(190%)',
          border: '1px solid var(--glass-border)',
          borderRadius: 'var(--radius-full)',
          boxShadow: 'var(--glass-shadow)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          gap: '12px',
          zIndex: 100,
          flexShrink: 0,
          transition: 'all var(--transition-normal)',
        }}
      >
        {/* Left: Brand Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="mobile-hamburger-btn"
            style={{
              display: 'none',
              alignItems: 'center',
              justifyContent: 'center',
              width: '34px',
              height: '34px',
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--border-default)',
              background: 'var(--glass-surface-subtle)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>

          <div
            onClick={() => navigate('/inbox')}
            style={{
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              userSelect: 'none',
              transition: 'opacity var(--transition-fast)',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.85' }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
          >
            <Logo collapsed={false} size="md" />
          </div>
        </div>

        {/* Center: Apple Segmented Pill Navigation Bar */}
        <nav
          className="desktop-pill-nav"
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'var(--bg-surface-subtle)',
            border: '1px solid var(--glass-border-subtle)',
            borderRadius: 'var(--radius-full)',
            padding: '3px',
            gap: '2px',
            boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.04)',
          }}
        >
          {navItems.map((item) => {
            const active = isNavActive(item.path)
            const Icon = item.icon
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 13px',
                  borderRadius: 'var(--radius-full)',
                  border: active ? '1px solid var(--glass-border)' : '1px solid transparent',
                  backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                  color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontSize: '12px',
                  fontWeight: active ? 600 : 500,
                  cursor: 'pointer',
                  boxShadow: active ? '0 2px 8px rgba(0, 0, 0, 0.08)' : 'none',
                  transition: 'all var(--transition-fast)',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.color = 'var(--text-primary)'
                    e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    e.currentTarget.style.color = 'var(--text-muted)'
                    e.currentTarget.style.backgroundColor = 'transparent'
                  }
                }}
              >
                <Icon size={13} strokeWidth={active ? 2.2 : 1.8} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Right Actions: Search Pill, Compose Pill, Theme Pill, User Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          {/* Search Pill */}
          <form
            onSubmit={handleSearchSubmit}
            style={{
              position: 'relative',
              width: searchFocused ? '220px' : '160px',
              transition: 'width var(--transition-normal)',
            }}
            className="header-search-form"
          >
            <Search
              size={13}
              strokeWidth={2}
              style={{
                position: 'absolute',
                left: '11px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-dim)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Tìm kiếm thư..."
              style={{
                width: '100%',
                padding: '6px 12px 6px 30px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-default)',
                fontSize: '12px',
                color: 'var(--text-primary)',
                outline: 'none',
                transition: 'all var(--transition-fast)',
              }}
            />
          </form>

          {/* Compose Pill Button */}
          <button
            type="button"
            onClick={() => navigate('/compose')}
            style={{
              padding: '6px 15px',
              borderRadius: 'var(--radius-full)',
              border: 'none',
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 10px rgba(99, 102, 241, 0.35)',
              transition: 'all var(--transition-fast)',
              whiteSpace: 'nowrap',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)'
              e.currentTarget.style.boxShadow = '0 4px 14px rgba(99, 102, 241, 0.45)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = '0 2px 10px rgba(99, 102, 241, 0.35)'
            }}
          >
            <PenSquare size={13} strokeWidth={2.2} />
            <span>Soạn thư</span>
          </button>

          {/* Theme Toggle Pill */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '2px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--glass-border-subtle)',
            }}
          >
            <ThemeToggle />
          </div>

          {/* User Profile Pill with Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                padding: '3px 9px 3px 3px',
                borderRadius: 'var(--radius-full)',
                border: '1px solid var(--glass-border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-surface)'
              }}
            >
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--accent-primary) 0%, #4338ca 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {(user?.full_name || user?.email || 'U')[0].toUpperCase()}
              </div>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  maxWidth: '90px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user?.full_name || user?.email?.split('@')[0]}
              </span>
              <ChevronDown size={12} color="var(--text-dim)" />
            </button>

            {userDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  minWidth: '200px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-popover)',
                  padding: '6px',
                  zIndex: 200,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '4px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {user?.full_name || 'Tài khoản'}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {user?.email}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUserDropdownOpen(false)
                    navigate('/profile')
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-xs)',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-secondary)',
                    fontSize: '12.5px',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <User size={14} />
                  <span>Hồ sơ cá nhân</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserDropdownOpen(false)
                    navigate('/settings/accounts')
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-xs)',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-secondary)',
                    fontSize: '12.5px',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Mail size={14} />
                  <span>Tài khoản kết nối</span>
                </button>

                <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '4px 0' }} />

                <button
                  type="button"
                  onClick={logout}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-xs)',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--danger)',
                    fontSize: '12.5px',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <LogOut size={14} />
                  <span>Đăng xuất</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-default)',
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            boxShadow: 'var(--shadow-md)',
            zIndex: 99,
          }}
        >
          {navItems.map((item) => {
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
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-full)',
                  border: 'none',
                  backgroundColor: active ? 'var(--accent-subtle)' : 'transparent',
                  color: active ? 'var(--accent-primary)' : 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: active ? 600 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* =========================================================================
          MAIN WORKSPACE (Full Width & Clean Layout)
          ========================================================================= */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          backgroundColor: 'var(--bg-app)',
          position: 'relative',
        }}
      >
        {children || <Outlet />}
      </main>

      {/* Responsive helper media queries */}
      <style>{`
        @media (max-width: 1024px) {
          .desktop-pill-nav {
            display: none !important;
          }
          .mobile-hamburger-btn {
            display: flex !important;
          }
          .header-search-form {
            width: 140px !important;
          }
          main {
            overflow-y: auto !important;
          }
        }
      `}</style>
    </div>
  )
}
