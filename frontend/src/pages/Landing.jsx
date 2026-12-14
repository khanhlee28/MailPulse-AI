import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CheckSquare,
  Clock3,
  PenLine,
  Inbox,
  LayoutDashboard,
  LockKeyhole,
  Mail,
  Menu,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import useAuthConfig from '../hooks/useAuthConfig'
import './Landing.css'

const navigation = [
  { href: '#features', label: 'Tính năng' },
  { href: '#how-it-works', label: 'Cách hoạt động' },
  { href: '#support', label: 'Hỗ trợ' },
]

function Brand({ footer = false }) {
  return (
    <a className={`landing-brand${footer ? ' landing-brand--footer' : ''}`} href="#top" aria-label="MailPulse AI - Trang chủ">
      <span className="landing-brand-mark"><Mail size={21} strokeWidth={2} /></span>
      <span>MailPulse <span>AI</span></span>
    </a>
  )
}

function DashboardPreview() {
  return (
    <div className="landing-dashboard-wrap" id="preview" aria-label="Giao diện minh họa MailPulse AI">
      <div className="landing-dashboard">
        <div className="landing-window-bar" aria-hidden="true">
          <i /><i /><i />
        </div>
        <div className="landing-dash-body">
          <aside className="landing-sidebar" aria-hidden="true">
            <div className="landing-side-logo"><Mail size={18} /> MailPulse AI</div>
            <div className="landing-side-link landing-side-link--active"><LayoutDashboard size={14} /><span>Tổng quan</span></div>
            <div className="landing-side-link"><Inbox size={14} /><span>Hộp thư</span></div>
            <div className="landing-side-link"><CheckSquare size={14} /><span>Việc cần làm</span></div>
            <div className="landing-side-link"><Clock3 size={14} /><span>Deadline</span></div>
            <div className="landing-side-link"><Settings size={14} /><span>Cài đặt</span></div>
            <div className="landing-plan"><Sparkles size={12} /> Trợ lý AI<br /><small>Luôn sẵn sàng hỗ trợ</small></div>
          </aside>

          <div className="landing-dash-main">
            <div className="landing-dash-top">
              <div className="landing-dash-title">Tổng quan hôm nay</div>
              <span className="landing-preview-tag">Dữ liệu minh họa</span>
            </div>
            <div className="landing-stats">
              <div className="landing-stat"><span className="landing-stat-icon"><Mail size={14} /></span><div><strong>1,284</strong><small>Email đã xử lý</small></div></div>
              <div className="landing-stat"><span className="landing-stat-icon"><CheckSquare size={14} /></span><div><strong>24</strong><small>Việc cần làm</small></div></div>
              <div className="landing-stat"><span className="landing-stat-icon"><CalendarDays size={14} /></span><div><strong>06</strong><small>Deadline sắp tới</small></div></div>
            </div>
            <div className="landing-dash-lower">
              <div className="landing-panel">
                <h3>Email quan trọng</h3>
                {[
                  ['Kế hoạch dự án Q1', 'Quan trọng'],
                  ['Cập nhật tiến độ', 'Công việc'],
                  ['Xác nhận lịch họp', 'Lịch họp'],
                ].map(([subject, category]) => (
                  <div className="landing-preview-email" key={subject}>
                    <Mail size={14} aria-hidden="true" /><span>{subject}</span><small>{category}</small>
                  </div>
                ))}
              </div>
              <div className="landing-panel landing-activity-panel">
                <h3>Trợ lý AI đã giúp</h3>
                <div className="landing-activity"><span><Sparkles size={13} /></span><div>Phân loại email quan trọng<small>Vừa xong</small></div></div>
                <div className="landing-activity"><span><Clock3 size={13} /></span><div>Nhận diện thời hạn công việc<small>5 phút trước</small></div></div>
                <div className="landing-activity"><span><Send size={13} /></span><div>Gợi ý nội dung phản hồi<small>10 phút trước</small></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const { config } = useAuthConfig()
  const handleStart = () => navigate(isAuthenticated ? '/dashboard' : config?.password_auth_enabled ? '/register' : '/login')
  const handleLogin = () => navigate(isAuthenticated ? '/dashboard' : '/login')

  return (
    <div className="landing-root" id="top">
      <header className="landing-header">
        <div className="landing-container landing-navbar">
          <Brand />
          <nav className={`landing-nav-links${menuOpen ? ' landing-nav-links--open' : ''}`} aria-label="Điều hướng chính">
            {navigation.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</a>
            ))}
          </nav>
          <div className="landing-nav-actions">
            <button type="button" className="landing-btn landing-btn--outline landing-login" onClick={handleLogin}>
              {isAuthenticated ? 'Vào tổng quan' : 'Đăng nhập'}
            </button>
            <button type="button" className="landing-btn landing-btn--primary landing-nav-cta" onClick={handleStart}>
              {isAuthenticated ? 'Mở ứng dụng' : 'Bắt đầu miễn phí'} <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="landing-menu-toggle"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-container landing-hero-grid">
            <div className="landing-hero-copy">
              <span className="landing-eyebrow"><Sparkles size={14} /> Nền tảng quản lý email thông minh</span>
              <h1>Một hộp thư.<br />Mọi công việc.<br /><span>Thông minh hơn với AI.</span></h1>
              <p>Gom email, việc cần làm và hạn chót vào một không gian làm việc, từ đọc thư đến chuẩn bị phản hồi.</p>
              <div className="landing-hero-buttons">
                <button type="button" className="landing-btn landing-btn--primary" onClick={handleStart}>
                  {isAuthenticated ? 'Mở tổng quan' : 'Bắt đầu miễn phí'} <ArrowRight size={16} />
                </button>
                <a className="landing-btn landing-btn--outline" href="#preview">
                  <span className="landing-play">▶</span> Xem giao diện
                </a>
              </div>
              <p className="landing-demo-note">Bản đồ án · Đăng nhập bằng Google. Đồng bộ Gmail và AI được giới thiệu bằng dữ liệu minh họa.</p>
            </div>
            <DashboardPreview />
          </div>
        </section>

        <section className="landing-container landing-features" id="features" aria-label="Tính năng nổi bật">
          <article className="landing-feature">
            <div className="landing-feature-icon"><Mail size={23} /></div>
            <div><h2>Quản lý nhiều tài khoản</h2><p>Kết nối và theo dõi nhiều tài khoản Gmail trong một hộp thư hợp nhất.</p></div>
          </article>
          <article className="landing-feature">
            <div className="landing-feature-icon"><Sparkles size={23} /></div>
            <div><h2>AI phân loại email</h2><p>Nhận diện thư quan trọng, yêu cầu phản hồi và nội dung cần lưu ý.</p></div>
          </article>
          <article className="landing-feature">
            <div className="landing-feature-icon"><CalendarDays size={23} /></div>
            <div><h2>Theo dõi deadline</h2><p>Tách hạn chót và việc cần làm từ email để bạn chủ động xử lý.</p></div>
          </article>
          <article className="landing-feature">
            <div className="landing-feature-icon"><PenLine size={23} /></div>
            <div><h2>Soạn thư cùng AI</h2><p>Gợi ý phản hồi theo giọng văn phù hợp với từng email.</p></div>
          </article>
          <article className="landing-feature">
            <div className="landing-feature-icon"><ShieldCheck size={23} /></div>
            <div><h2>Bạn luôn kiểm soát</h2><p>Bạn xem lại nội dung và quyết định khi nào gửi thư.</p></div>
          </article>
        </section>

        <section className="landing-container landing-workflow" id="how-it-works">
          <h2>Cách MailPulse AI hoạt động</h2>
          <ol>
            {[
              [Inbox, 'Tập trung email', 'Xem thư từ các hộp thư đã kết nối.'],
              [Sparkles, 'Nhận diện việc cần làm', 'Tìm thư quan trọng và hạn chót.'],
              [CheckSquare, 'Xử lý theo ưu tiên', 'Theo dõi công việc và duyệt thư trước khi gửi.'],
            ].map(([Icon, title, description]) => (
              <li key={title}><Icon aria-hidden="true" size={23} /><div><h3>{title}</h3><p>{description}</p></div></li>
            ))}
          </ol>
        </section>
      </main>

      <section className="landing-cta-section">
        <div className="landing-cta-card">
          <div><h2>Khám phá không gian làm việc MailPulse AI</h2><p>Đăng nhập để mở trang tổng quan của bạn.</p></div>
          <button type="button" className="landing-btn landing-btn--primary" onClick={handleStart}>
            {isAuthenticated ? 'Mở hộp thư' : 'Bắt đầu sử dụng'} <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <footer className="landing-footer" id="support">
        <div className="landing-container landing-footer-inner">
          <div className="landing-footer-brand">
            <Brand footer />
            <p>Một không gian. Mọi email. Công việc rõ ràng hơn.</p>
            <small>© 2026 MailPulse AI · Đề tài DACS2 - VKU</small>
          </div>
          <div className="landing-footer-links">
            <div><h3>Sản phẩm</h3><a href="#features">Tính năng</a><a href="#how-it-works">Cách hoạt động</a></div>
            <div><h3>Tài khoản</h3><button type="button" onClick={handleLogin}>Đăng nhập</button><button type="button" onClick={handleStart}>Tạo tài khoản</button></div>
            <div><h3>Bảo mật &amp; Pháp lý</h3><span><LockKeyhole size={13} /> Xác thực Google OAuth</span><span><ShieldCheck size={13} /> Bạn duyệt trước khi gửi</span><Link to="/privacy">Quyền riêng tư</Link><Link to="/terms">Điều khoản sử dụng</Link><Link to="/ai-policy">Chính sách AI (Opt-in)</Link><Link to="/subprocessors">Bên xử lý dữ liệu</Link><Link to="/data-retention">Lưu trữ &amp; Xóa dữ liệu</Link><Link to="/cookie-policy">Cookie &amp; Lưu trữ</Link><Link to="/security-incident">Xử lý sự cố bảo mật</Link></div>
          </div>
        </div>
      </footer>
    </div>
  )
}
