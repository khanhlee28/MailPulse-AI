import React, { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  ArrowLeft,
  Bot,
  Clock,
  Cookie,
  FileText,
  Mail,
  Server,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { betaService } from '../services/betaService'

export const POLICY_VERSION = 'v1.0'
export const POLICY_EFFECTIVE_DATE = '05/12/2026'

export const POLICY_NAV_ITEMS = [
  { to: '/privacy', label: 'Quyền riêng tư', icon: ShieldCheck },
  { to: '/terms', label: 'Điều khoản sử dụng', icon: FileText },
  { to: '/ai-policy', label: 'Minh bạch AI (Opt-in)', icon: Bot },
  { to: '/subprocessors', label: 'Bên xử lý dữ liệu', icon: Server },
  { to: '/data-retention', label: 'Lưu trữ & Xóa dữ liệu', icon: Clock },
  { to: '/cookie-policy', label: 'Cookie & Lưu trữ cục bộ', icon: Cookie },
  { to: '/security-incident', label: 'Ứng phó sự cố', icon: ShieldAlert },
]

export const DEFAULT_DISCLOSURE = {
  operator: 'MailPulse AI',
  ai_provider: 'mock',
  ai_endpoint: null,
  ai_policy_version: POLICY_VERSION,
  ai_requires_opt_in: true,
  backend_host_region: 'Singapore (Render)',
  database_provider: 'PostgreSQL (Render / Neon)',
  database_region: 'Singapore',
  retention_days: 30,
  automatic_retention_enforced: false,
  subprocessors: [
    'Google LLC (Google OAuth 2.0 & Gmail API)',
    'Render (Backend API Hosting)',
    'Neon / Render PostgreSQL (Database)',
    'Ollama / Configured LLM Provider (chỉ khi bật AI Opt-in)',
  ],
}

export function usePublicDisclosure() {
  const [disclosure, setDisclosure] = useState(DEFAULT_DISCLOSURE)

  useEffect(() => {
    let active = true
    betaService
      .getPublicDisclosure()
      .then((data) => {
        if (active && data) {
          setDisclosure({ ...DEFAULT_DISCLOSURE, ...data })
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  return disclosure
}

export default function LegalLayout({
  title,
  subtitle,
  badgeLabel,
  icon: Icon = ShieldCheck,
  children,
}) {
  const { isAuthenticated } = useAuth()

  return (
    <div className="privacy-page">
      <div className="legal-shell">
        <header className="privacy-header">
          <Link to={isAuthenticated ? '/inbox' : '/'} className="privacy-back-link">
            <ArrowLeft size={16} />
            {isAuthenticated ? 'Quay lại hộp thư' : 'Về trang chủ'}
          </Link>
          <div className="privacy-brand">
            <span className="privacy-brand-mark">
              <Mail size={18} />
            </span>
            <span>MailPulse AI · Trung tâm Pháp lý &amp; Bảo mật</span>
          </div>
        </header>

        <div className="legal-grid-layout">
          <aside className="legal-sidebar glass-panel" aria-label="Mục lục chính sách">
            <div className="legal-sidebar-meta">
              <span className="legal-version-pill">Phiên bản {POLICY_VERSION}</span>
              <span className="legal-date-meta">Hiệu lực: {POLICY_EFFECTIVE_DATE}</span>
            </div>
            <nav className="legal-nav-list">
              {POLICY_NAV_ITEMS.map((item) => {
                const NavIcon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `legal-nav-item${isActive ? ' legal-nav-item--active' : ''}`
                    }
                  >
                    <NavIcon size={15} />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
            <div className="legal-sidebar-auth">
              {isAuthenticated ? (
                <Link to="/profile" className="legal-auth-link">
                  Quản lý quyền AI &amp; Cài đặt →
                </Link>
              ) : (
                <>
                  <Link to="/login" className="legal-auth-link">
                    Đăng nhập tài khoản →
                  </Link>
                  <Link to="/register" className="legal-auth-link">
                    Đăng ký bằng mã mời →
                  </Link>
                </>
              )}
            </div>
          </aside>

          <main className="legal-main">
            <section className="privacy-hero glass-panel">
              <div className="privacy-badge">
                <Icon size={15} />
                {badgeLabel} · Phiên bản {POLICY_VERSION}
              </div>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </section>

            <div className="legal-content">{children}</div>
          </main>
        </div>

        <footer className="privacy-footer">
          <span>
            MailPulse AI · Phiên bản chính sách {POLICY_VERSION} · Hiệu lực từ {POLICY_EFFECTIVE_DATE}
          </span>
          <div className="privacy-footer-actions">
            {POLICY_NAV_ITEMS.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </div>
        </footer>
      </div>
    </div>
  )
}
