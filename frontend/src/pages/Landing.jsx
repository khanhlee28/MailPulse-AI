import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  CalendarDays,
  CheckSquare,
  Clock3,
  FileText,
  Inbox,
  LayoutDashboard,
  LockKeyhole,
  Mail,
  Menu,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import BetaDataWarning from '../components/BetaDataWarning'
import './Landing.css'

const navigation = [
  { href: '#features', label: 'Tính năng' },
  { href: '#solutions', label: 'Giải pháp' },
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
            <div className="landing-side-logo"><Mail size={20} /></div>
            <div className="landing-side-link landing-side-link--active"><LayoutDashboard size={14} /><span>Tổng quan</span></div>
            <div className="landing-side-link"><Inbox size={14} /><span>Hộp thư</span></div>
            <div className="landing-side-link"><CheckSquare size={14} /><span>Việc cần làm</span></div>
            <div className="landing-side-link"><Clock3 size={14} /><span>Deadline</span></div>
            <div className="landing-side-link"><Settings size={14} /><span>Cài đặt</span></div>
            <div className="landing-plan"><Sparkles size={12} /> Trợ lý AI<br /><small>Luôn sẵn sàng hỗ trợ</small></div>
          </aside>

          <div className="landing-dash-main">
            <div className="landing-dash-top">
              <div className="landing-dash-title">Tổng quan</div>
              <div className="landing-search"><Search size={11} /> Tìm kiếm...</div>
            </div>
            <div className="landing-stats">
              <div className="landing-stat"><span className="landing-stat-icon"><Mail size={14} /></span><div><strong>1,284</strong><small>Email đã xử lý</small></div></div>
              <div className="landing-stat"><span className="landing-stat-icon"><CheckSquare size={14} /></span><div><strong>24</strong><small>Việc cần làm</small></div></div>
              <div className="landing-stat"><span className="landing-stat-icon"><CalendarDays size={14} /></span><div><strong>06</strong><small>Deadline sắp tới</small></div></div>
              <div className="landing-stat"><span className="landing-stat-icon"><Sparkles size={14} /></span><div><strong>AI</strong><small>Phân loại thông minh</small></div></div>
            </div>
            <div className="landing-dash-lower">
              <div className="landing-panel">
                <h3>Hoạt động email</h3>
                <div className="landing-chart">
                  <svg viewBox="0 0 420 150" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M0 120 C35 108 43 95 78 99 S130 57 164 70 S215 85 245 51 S300 25 328 40 S378 62 420 24" fill="none" stroke="#48664c" strokeWidth="3" strokeLinecap="round" />
                    <path d="M0 120 C35 108 43 95 78 99 S130 57 164 70 S215 85 245 51 S300 25 328 40 S378 62 420 24 L420 150 L0 150Z" fill="#e8eee4" opacity=".65" />
                  </svg>
                </div>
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

  const handleStart = () => navigate(isAuthenticated ? '/inbox' : '/register')
  const handleLogin = () => navigate(isAuthenticated ? '/inbox' : '/login')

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
              {isAuthenticated ? 'Vào hộp thư' : 'Đăng nhập'}
            </button>
            <button type="button" className="landing-btn landing-btn--primary landing-nav-cta" onClick={handleStart}>
              {isAuthenticated ? 'Mở ứng dụng' : 'Tham gia beta'} <ArrowRight size={15} />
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
              <h1>Kết nối email.<br /><span>Làm việc hiệu quả hơn.</span></h1>
              <p>
                MailPulse AI giúp bạn gom nhiều tài khoản Gmail về một nơi, tự động phân loại thư,
                nhận diện việc cần làm và theo dõi deadline — để không bỏ lỡ điều quan trọng.
              </p>
              <BetaDataWarning />
              <div className="landing-hero-buttons">
                <button type="button" className="landing-btn landing-btn--primary" onClick={handleStart}>
                  Tham gia beta riêng tư <ArrowRight size={16} />
                </button>
                <a className="landing-btn landing-btn--outline" href="#preview">
                  <span className="landing-play">▶</span> Xem giao diện
                </a>
              </div>
              <div className="landing-social-proof">
                <div className="landing-avatars" aria-hidden="true"><span /><span /><span /><span /></div>
                <span>Thiết kế cho công việc bận rộn, tập trung và rõ ràng hơn</span>
              </div>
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
            <div className="landing-feature-icon"><Bot size={23} /></div>
            <div><h2>Soạn thư cùng AI</h2><p>Gợi ý phản hồi theo phong cách phù hợp, bạn luôn là người duyệt cuối.</p></div>
          </article>
        </section>

        <section className="landing-container landing-solutions" id="solutions">
          <div className="landing-product-preview" aria-label="Minh họa màn hình soạn thư">
            <div className="landing-product-sidebar">
              <Mail size={17} /><LayoutDashboard size={16} /><Inbox size={16} /><CheckSquare size={16} /><Settings size={16} />
            </div>
            <div className="landing-product-content">
              <h2>Soạn thư với AI</h2>
              <div className="landing-template-search"><Search size={13} /> Viết nội dung email...</div>
              <div className="landing-template-tabs"><b>Trang trọng</b><span>Thân thiện</span><span>Ngắn gọn</span></div>
              <div className="landing-template-cards">
                <div><FileText size={17} /><b>Phản hồi công việc</b><small>Rõ ràng, chuyên nghiệp</small></div>
                <div><Bot size={17} /><b>Điều chỉnh giọng văn</b><small>Theo ngữ cảnh của bạn</small></div>
                <div><ShieldCheck size={17} /><b>Bạn duyệt trước</b><small>Không tự gửi email</small></div>
              </div>
            </div>
          </div>
          <div className="landing-solutions-copy">
            <span className="landing-section-tag">TRỢ LÝ AI CÓ KIỂM SOÁT</span>
            <h2>Phản hồi chuyên nghiệp, vẫn giữ quyền chủ động</h2>
            <p>
              Tạo bản nháp nhanh hơn với gợi ý nội dung và phong cách phù hợp. MailPulse AI hỗ trợ
              bạn chuẩn bị thư, còn quyết định chỉnh sửa và gửi luôn thuộc về bạn.
            </p>
            <button type="button" className="landing-btn landing-btn--outline" onClick={handleStart}>
              Khám phá MailPulse AI <ArrowRight size={15} />
            </button>
          </div>
        </section>
      </main>

      <section className="landing-cta-section">
        <div className="landing-cta-card">
          <h2>Một hộp thư gọn gàng hơn.<br /><span>Một ngày làm việc chủ động hơn.</span></h2>
          <p>Bắt đầu quản lý email, công việc và deadline trong cùng một không gian.</p>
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
            <div><h3>Sản phẩm</h3><a href="#features">Tính năng</a><a href="#solutions">Trợ lý AI</a></div>
            <div><h3>Tài khoản</h3><button type="button" onClick={handleLogin}>Đăng nhập</button><button type="button" onClick={handleStart}>Tạo tài khoản</button></div>
            <div><h3>Bảo mật &amp; Pháp lý</h3><span><LockKeyhole size={13} /> Xác thực Google OAuth</span><span><ShieldCheck size={13} /> Bạn duyệt trước khi gửi</span><Link to="/privacy">Quyền riêng tư</Link><Link to="/terms">Điều khoản sử dụng</Link><Link to="/ai-policy">Chính sách AI (Opt-in)</Link><Link to="/subprocessors">Bên xử lý dữ liệu</Link><Link to="/data-retention">Lưu trữ &amp; Xóa dữ liệu</Link><Link to="/cookie-policy">Cookie &amp; Lưu trữ</Link><Link to="/security-incident">Xử lý sự cố bảo mật</Link></div>
          </div>
        </div>
      </footer>
    </div>
  )
}
