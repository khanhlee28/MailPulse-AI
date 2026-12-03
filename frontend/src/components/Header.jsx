import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Inbox,
  PenSquare,
  FileText,
  Sparkles,
  Settings,
  LogOut,
  User
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'

export default function Header() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()

  const isActive = (path) => {
    if (path === '/inbox') return location.pathname === '/inbox' || location.pathname.startsWith('/emails')
    return location.pathname === path
  }

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        height: 'var(--header-height)',
        backgroundColor: 'var(--bg-header)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border-default)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      {/* Brand */}
      <div
        style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
        onClick={() => navigate('/inbox')}
      >
        <Logo size="md" />
      </div>

      {/* Nav links */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button
          type="button"
          onClick={() => navigate('/compose')}
          style={{
            padding: '6px 12px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: isActive('/compose') ? 'var(--accent-primary)' : 'var(--accent-subtle)',
            color: isActive('/compose') ? 'var(--accent-text)' : 'var(--accent-text-subtle)',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all var(--transition-fast)',
          }}
        >
          <PenSquare size={14} strokeWidth={2.2} />
          <span>Soạn thư</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/inbox')}
          style={{
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            background: isActive('/inbox') ? 'var(--accent-subtle)' : 'var(--bg-surface)',
            color: isActive('/inbox') ? 'var(--accent-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: isActive('/inbox') ? 600 : 500,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Inbox size={14} />
          <span>Hộp thư</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/drafts')}
          style={{
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            background: isActive('/drafts') ? 'var(--accent-subtle)' : 'var(--bg-surface)',
            color: isActive('/drafts') ? 'var(--accent-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: isActive('/drafts') ? 600 : 500,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <FileText size={14} />
          <span>Bản nháp</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/personas')}
          style={{
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            background: isActive('/personas') ? 'var(--accent-subtle)' : 'var(--bg-surface)',
            color: isActive('/personas') ? 'var(--accent-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: isActive('/personas') ? 600 : 500,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Sparkles size={14} />
          <span>Personas</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/settings/accounts')}
          style={{
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            background: isActive('/settings/accounts') ? 'var(--accent-subtle)' : 'var(--bg-surface)',
            color: isActive('/settings/accounts') ? 'var(--accent-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: isActive('/settings/accounts') ? 600 : 500,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Settings size={14} />
          <span>Tài khoản</span>
        </button>
      </nav>

      {/* Right controls: Theme Switcher & User Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <ThemeToggle variant="segmented" />

        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-hover) 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '11px',
              }}
            >
              {(user.full_name || user.email || 'U')[0].toUpperCase()}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={logout}
          title="Đăng xuất"
          style={{
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--danger-border)',
            background: 'var(--danger-bg)',
            color: 'var(--danger)',
            cursor: 'pointer',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          <LogOut size={13} />
          <span>Thoát</span>
        </button>
      </div>
    </header>
  )
}
