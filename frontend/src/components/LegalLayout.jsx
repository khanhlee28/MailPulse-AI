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
  UserX,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { betaService } from '../services/betaService'

export const POLICY_VERSION = 'v1.1'
export const POLICY_EFFECTIVE_DATE = '13/12/2026'
export const POLICY_VERSIONS = {
  privacy: 'v1.3',
  terms: 'v1.3',
  ai_processing: 'v1.1',
  beta_participation: 'beta-v1.1',
  cookie: 'v1.2',
  data_retention: 'v1.3',
  subprocessors: 'v1.1',
  account_deletion: 'v1.1',
  security_incident: 'v1.2',
}

export const POLICY_NAV_ITEMS = [
  { to: '/privacy', label: 'Quyền riêng tư', icon: ShieldCheck },
  { to: '/terms', label: 'Điều khoản sử dụng', icon: FileText },
  { to: '/ai-policy', label: 'Minh bạch AI (Opt-in)', icon: Bot },
  { to: '/subprocessors', label: 'Bên xử lý dữ liệu', icon: Server },
  { to: '/data-retention', label: 'Lưu trữ & Xóa dữ liệu', icon: Clock },
  { to: '/account-deletion', label: 'Xóa tài khoản & DSR', icon: UserX },
  { to: '/cookie-policy', label: 'Cookie & Lưu trữ cục bộ', icon: Cookie },
  { to: '/security-incident', label: 'Bảo mật & Sự cố', icon: ShieldAlert },
]

export const DEFAULT_DISCLOSURE = {
  operator: 'MailPulse AI',
  operator_name: 'MailPulse AI',
  contact_email: null,
  environment: 'unknown',
  ai_provider: 'unavailable',
  ai_status: 'unknown',
  ai_opt_in_available: false,
  ai_model: null,
  ai_policy_version: POLICY_VERSIONS.ai_processing,
  policy_versions: POLICY_VERSIONS,
  ai_requires_opt_in: true,
  backend_host_region: 'Configured by deployment',
  database_provider: 'Configured by deployment',
  database_region: 'Configured by deployment',
  retention_days: 30,
  automatic_retention_enforced: false,
  retention_statement:
    'No automatic retention job is configured. The post-beta cleanup period is an operational target and must be performed manually.',
  support_contact: 'Biểu mẫu Phản hồi Beta tại /settings/accounts (hoặc mục Hồ sơ cá nhân)',
  subprocessors: [],
  disclosure_error: false,
}

export function usePublicDisclosure() {
  const [disclosure, setDisclosure] = useState({ ...DEFAULT_DISCLOSURE })

  useEffect(() => {
    let active = true
    betaService
      .getPublicDisclosure()
      .then((data) => {
        if (active && data) {
          setDisclosure({
            ...DEFAULT_DISCLOSURE,
            ...data,
            policy_versions: {
              ...POLICY_VERSIONS,
              ...(data.policy_versions || {}),
            },
            disclosure_error: false,
          })
        }
      })
      .catch(() => {
        if (active) {
          setDisclosure({ ...DEFAULT_DISCLOSURE, disclosure_error: true })
        }
      })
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
  policyId = 'subprocessors',
  children,
}) {
  const { isAuthenticated } = useAuth()
  const disclosure = usePublicDisclosure()
  const operatorName = disclosure.operator_name || disclosure.operator || 'MailPulse AI'
  const contactChannel =
    disclosure.contact_email ||
    disclosure.support_contact ||
    'Biểu mẫu Phản hồi Beta tại /settings/accounts'
  const envLabel =
    disclosure.environment === 'beta' || disclosure.environment === 'private-beta'
      ? 'Private Beta (3–5 tài khoản mời)'
      : disclosure.environment === 'production'
      ? 'Production'
      : disclosure.environment === 'development'
      ? 'Development / Local'
      : 'Chưa xác minh'
  const policyVersion =
    disclosure.policy_versions?.[policyId] || POLICY_VERSIONS[policyId] || POLICY_VERSION
  const aiPolicyVersion = disclosure.ai_policy_version || POLICY_VERSIONS.ai_processing
  const aiProvider = disclosure.ai_provider || 'unavailable'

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
              <span className="legal-version-pill">Phiên bản {policyVersion}</span>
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
                {badgeLabel} · Phiên bản {policyVersion}
              </div>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </section>

            <section className="legal-callout glass-panel" aria-label="Thông tin chủ thể vận hành và trạng thái runtime">
              <div>
                <strong>Chủ thể vận hành:</strong> {operatorName} ·{' '}
                <strong>Phiên bản tài liệu:</strong> <code>{policyVersion}</code> (hiệu lực{' '}
                {POLICY_EFFECTIVE_DATE}) · <strong>AI Opt-in runtime:</strong>{' '}
                <code>{aiPolicyVersion}</code>
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>Kênh tiếp nhận quyền dữ liệu &amp; khiếu nại (DSR):</strong>{' '}
                {disclosure.contact_email ? (
                  <a href={`mailto:${disclosure.contact_email}`}>{disclosure.contact_email}</a>
                ) : (
                  <span>{contactChannel}</span>
                )}{' '}
                · <Link to="/account-deletion">Quy trình tự xóa &amp; DSR</Link>
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>Trạng thái vận hành thực tế:</strong> Môi trường <code>{envLabel}</code> · AI Provider:{' '}
                <code>{aiProvider}</code> · Trạng thái AI:{' '}
                <code>{disclosure.ai_status || 'unknown'}</code>
                {disclosure.ai_model ? (
                  <>
                    {' '}
                    (<code>{disclosure.ai_model}</code>)
                  </>
                ) : null}{' '}
                · Dọn dẹp tự động theo lịch:{' '}
                <code>{disclosure.automatic_retention_enforced ? 'Đang bật' : 'Chưa bật (xóa thủ công / tự xóa)'}</code>
              </div>
              {disclosure.disclosure_error && (
                <div role="alert" style={{ marginTop: 6 }}>
                  Không tải được thông tin runtime từ backend; trạng thái AI được coi là chưa xác minh.
                </div>
              )}
            </section>

            <div className="legal-content">{children}</div>
          </main>
        </div>

        <footer className="privacy-footer">
          <span>
            MailPulse AI · Phiên bản chính sách {policyVersion} · Hiệu lực từ {POLICY_EFFECTIVE_DATE}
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
