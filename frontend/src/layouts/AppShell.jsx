import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import { ChevronDown, LogOut, Menu, Search, Settings, User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import ThemeToggle from '../components/ThemeToggle'
import './WorkspacePages.css'
import WorkspaceSidebar, { SIDEBAR_MOBILE_QUERY } from '../components/WorkspaceSidebar'

export default function AppShell({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const menuButton = useRef(null)
  const workspace = useRef(null)

  useEffect(() => {
    setMobileMenuOpen(false)
    setUserDropdownOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const media = window.matchMedia(SIDEBAR_MOBILE_QUERY)
    const closeOnDesktop = () => { if (!media.matches) setMobileMenuOpen(false) }
    media.addEventListener('change', closeOnDesktop)
    return () => media.removeEventListener('change', closeOnDesktop)
  }, [])

  useEffect(() => {
    const element = workspace.current
    element.inert = mobileMenuOpen
    return () => { element.inert = false }
  }, [mobileMenuOpen])

  const closeMobileMenu = (restoreFocus = false) => {
    setMobileMenuOpen(false)
    if (restoreFocus) requestAnimationFrame(() => menuButton.current?.focus())
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/inbox?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <div className="app-layout-root">
      <WorkspaceSidebar
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={closeMobileMenu}
      />
      {mobileMenuOpen && (
        <div className="mobile-backdrop" aria-hidden="true" onClick={() => closeMobileMenu(true)} />
      )}

      <div className="app-main-column" ref={workspace}>
        {/* Crisp Slim Topbar (Height ~48px) */}
        <header className="app-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Mobile hamburger button */}
            <button
              type="button"
              className="topbar-hamburger-btn"
              ref={menuButton}
              aria-controls="workspace-sidebar"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu"
            >
              <Menu size={18} />
            </button>

            {/* Current Workspace Page indicator */}
            <div className="topbar-page-title">
              Không gian MailPulse
            </div>
          </div>

          {/* Center Search Bar */}
          <form onSubmit={handleSearchSubmit} className="topbar-search-form">
            <Search size={14} color="var(--text-dim)" />
            <input
              type="text"
              placeholder="Tìm thư theo tiêu đề hoặc người gửi…"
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
                      {user?.full_name || 'Tài khoản'}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {user?.email}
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
            z-index: 95;
          }
        }
      `}</style>
    </div>
  )
}
