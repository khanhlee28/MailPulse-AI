import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Calendar, CheckSquare, ChevronDown, ChevronsLeft, ChevronsRight, CircleHelp,
  Clock, CreditCard, FileText, Inbox, LayoutDashboard, Layers, Link2, Mail,
  Megaphone, MessageSquare, Plus, Settings, ShieldCheck, Sparkles, Trash2, X,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { analysisService } from '../services/analysisService'
import { betaService } from '../services/betaService'
import './WorkspaceSidebar.css'

export const SIDEBAR_MOBILE_QUERY = '(max-width: 900px)'
const collapseKey = 'mailpulse.sidebar.collapsed'
const countFormat = new Intl.NumberFormat('vi-VN')

function SidebarLink({ to, icon: Icon, label, active, count, onClick }) {
  const hasCount = Number.isFinite(count) && count > 0
  return (
    <Link to={to} reloadDocument={to.startsWith('/#')} onClick={onClick} className="workspace-sidebar-link"
      aria-current={active ? 'page' : undefined}
      aria-label={hasCount ? `${label}, ${countFormat.format(count)}` : label}>
      <Icon aria-hidden="true" />
      <span className="workspace-sidebar-label">{label}</span>
      {hasCount && <span className="workspace-sidebar-count" aria-hidden="true">{count > 999 ? '999+' : countFormat.format(count)}</span>}
      <span className="workspace-sidebar-tooltip" aria-hidden="true">{label}</span>
    </Link>
  )
}

function getAiStatus(disclosure, enabled) {
  if (!disclosure) return 'Chưa xác định'
  if (disclosure.ai_status === 'development_mock') return 'Chế độ mô phỏng'
  if (disclosure.ai_status === 'configured_not_health_checked') {
    return enabled ? 'Đã bật · Chưa kiểm tra' : 'Chưa bật cho tài khoản'
  }
  return 'Chưa khả dụng'
}

export default function WorkspaceSidebar({ mobileOpen, onOpenMobile, onCloseMobile }) {
  const { betaStatus, aiProcessingEnabled } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [summary, setSummary] = useState(null)
  const [fallbackDisclosure, setFallbackDisclosure] = useState(null)
  const [categoriesOpen, setCategoriesOpen] = useState(true)
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(collapseKey) === 'true' } catch { return false }
  })
  const drawer = useRef(null)
  const closeButton = useRef(null)
  const { pathname, search } = location
  const category = pathname === '/inbox' ? new URLSearchParams(search).get('category') : null
  const disclosure = betaStatus?.disclosure || fallbackDisclosure

  useEffect(() => {
    let active = true
    analysisService.getDashboardSummary().then((data) => {
      if (active) setSummary(data)
    }).catch(() => { if (active) setSummary(null) })
    return () => { active = false }
  }, [pathname, search])

  useEffect(() => {
    if (betaStatus?.disclosure) return
    let active = true
    betaService.getConsentStatus().then((data) => {
      if (active) setFallbackDisclosure(data?.disclosure)
    }).catch(() => {})
    return () => { active = false }
  }, [betaStatus?.disclosure])

  useEffect(() => {
    try { localStorage.setItem(collapseKey, String(collapsed)) } catch { /* Session-only preference. */ }
  }, [collapsed])

  useEffect(() => {
    if (mobileOpen) closeButton.current?.focus()
  }, [mobileOpen])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.defaultPrevented) return
      if (mobileOpen && event.key === 'Escape') {
        event.preventDefault()
        onCloseMobile(true)
        return
      }
      if (mobileOpen && event.key === 'Tab') {
        const links = [...drawer.current.querySelectorAll('a[href], button:not([disabled])')]
          .filter((item) => item.getClientRects().length > 0)
        const first = links[0]
        const last = links.at(-1)
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
        return
      }
      if (event.repeat || event.isComposing || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return
      if (event.target.closest?.('input, textarea, select, [contenteditable]')) return
      if (event.code === 'KeyB') {
        event.preventDefault()
        if (window.matchMedia(SIDEBAR_MOBILE_QUERY).matches) {
          if (mobileOpen) onCloseMobile(true)
          else onOpenMobile()
        } else setCollapsed((value) => !value)
      } else if (event.code === 'KeyY') {
        event.preventDefault()
        navigate('/compose')
        onCloseMobile()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen, navigate, onCloseMobile, onOpenMobile])

  const breakdown = summary?.category_breakdown || {}
  const primary = [
    ['/dashboard', 'Tổng quan', LayoutDashboard, pathname === '/dashboard'],
    ['/inbox', 'Hộp thư', Inbox, (pathname === '/inbox' && !category) || pathname.startsWith('/emails/'), summary?.unread_emails],
    ['/drafts', 'Bản nháp', FileText, pathname === '/drafts'],
    ['/actions', 'Việc cần làm', CheckSquare, pathname === '/actions', summary?.pending_actions],
    ['/deadlines', 'Hạn chót', Clock, pathname === '/deadlines', summary?.upcoming_deadlines],
  ]
  const categories = [
    ['APPROVAL', 'Cần phê duyệt', ShieldCheck, breakdown.APPROVAL],
    ['NEED_REPLY', 'Cần phản hồi', MessageSquare, summary?.need_reply_count ?? breakdown.NEED_REPLY],
    ['TASK', 'Dự án & Báo cáo', Layers, breakdown.TASK],
    ['MEETING', 'Lịch họp', Calendar, breakdown.MEETING],
    ['NOTIFICATION', 'Biên lai & Thông báo', CreditCard, breakdown.NOTIFICATION],
    ['DEADLINE', 'Thư có hạn chót', Clock, breakdown.DEADLINE],
    ['PROMOTION', 'Quảng cáo & Ưu đãi', Megaphone, breakdown.PROMOTION],
    ['SPAM_OR_LOW_PRIORITY', 'Thư rác & Ít ưu tiên', Trash2, breakdown.SPAM_OR_LOW_PRIORITY],
  ]
  const status = getAiStatus(disclosure, aiProcessingEnabled)
  const closeOnNavigate = () => onCloseMobile()
  const sidebarClass = ['workspace-sidebar', collapsed && 'workspace-sidebar--collapsed', mobileOpen && 'workspace-sidebar--open'].filter(Boolean).join(' ')

  return (
    <aside id="workspace-sidebar" ref={drawer} className={sidebarClass} aria-label="Điều hướng không gian làm việc"
      role={mobileOpen ? 'dialog' : undefined} aria-modal={mobileOpen || undefined}>
      <div className="workspace-sidebar-header">
        <Link to="/dashboard" className="workspace-sidebar-brand" aria-label="MailPulse AI, Tổng quan" onClick={closeOnNavigate}>
          <span className="workspace-sidebar-mark"><Mail size={19} aria-hidden="true" /></span>
          <span className="workspace-sidebar-wordmark">MailPulse <small>AI</small></span>
        </Link>
        <button type="button" className="workspace-sidebar-toggle" onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'} aria-expanded={!collapsed}
          aria-keyshortcuts="Alt+Shift+B" title={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}>
          {collapsed ? <ChevronsRight size={18} aria-hidden="true" /> : <ChevronsLeft size={18} aria-hidden="true" />}
        </button>
        <button type="button" className="workspace-sidebar-close" ref={closeButton} onClick={() => onCloseMobile(true)} aria-label="Đóng menu">
          <X size={19} aria-hidden="true" />
        </button>
      </div>
      <Link to="/compose" onClick={closeOnNavigate} className="workspace-sidebar-compose" aria-label="Soạn thư mới"
        aria-keyshortcuts="Alt+Shift+Y">
        <Plus size={20} aria-hidden="true" /><span className="workspace-sidebar-label">Soạn thư mới</span>
        <span className="workspace-sidebar-tooltip" aria-hidden="true">Soạn thư mới</span>
      </Link>
      <div className="workspace-sidebar-scroll">
        <nav className="workspace-sidebar-group" aria-label="Không gian làm việc">
          <div className="workspace-sidebar-heading" aria-hidden="true">Không gian làm việc</div>
          {primary.map(([to, label, icon, active, count]) => <SidebarLink key={to} {...{ to, label, icon, active, count }} onClick={closeOnNavigate} />)}
        </nav>
        <nav className="workspace-sidebar-group" aria-label="Phân loại thông minh">
          <button type="button" className="workspace-sidebar-heading workspace-sidebar-group-toggle" aria-expanded={categoriesOpen}
            aria-controls="workspace-sidebar-categories" aria-label="Phân loại thông minh" onClick={() => setCategoriesOpen(!categoriesOpen)}>
            <Layers className="workspace-sidebar-group-icon" aria-hidden="true" size={16} />
            <span className="workspace-sidebar-label">Phân loại thông minh</span>
            <ChevronDown className="workspace-sidebar-chevron" aria-hidden="true" size={15} />
            <span className="workspace-sidebar-tooltip" aria-hidden="true">Phân loại thông minh</span>
          </button>
          <div id="workspace-sidebar-categories" hidden={!categoriesOpen}>
            {categories.map(([key, label, icon, count]) => (
              <SidebarLink key={key} to={`/inbox?category=${key}`} {...{ label, icon, count }} active={category === key} onClick={closeOnNavigate} />
            ))}
          </div>
        </nav>
        <nav className="workspace-sidebar-group" aria-label="Công cụ AI">
          <div className="workspace-sidebar-heading" aria-hidden="true">Công cụ AI</div>
          <SidebarLink to="/personas" label="Phong cách viết" icon={Sparkles} active={pathname === '/personas'} onClick={closeOnNavigate} />
        </nav>
      </div>
      <div className="workspace-sidebar-footer">
        <nav aria-label="Cài đặt và trợ giúp">
          <SidebarLink to="/profile" label="Cài đặt" icon={Settings} active={pathname === '/profile'} onClick={closeOnNavigate} />
          <SidebarLink to="/settings/accounts" label="Tài khoản kết nối" icon={Link2} active={['/settings/accounts', '/accounts'].includes(pathname)} onClick={closeOnNavigate} />
          <SidebarLink to="/#support" label="Trợ giúp" icon={CircleHelp} onClick={closeOnNavigate} />
        </nav>
        <div className="workspace-sidebar-status" role="status" aria-label={`Trạng thái AI: ${status}`}>
          <span className="workspace-sidebar-dot" aria-hidden="true" />
          <span className="workspace-sidebar-label"><strong>Trạng thái AI</strong><small>{status}</small></span>
          <span className="workspace-sidebar-tooltip" aria-hidden="true">{status}</span>
        </div>
      </div>
    </aside>
  )
}
