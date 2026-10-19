import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  Shield,
  Mail,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  ChevronRight,
  Bot,
  Lock,
  Zap,
  Star,
  Check,
  Calendar,
  Send,
  Eye,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'

export default function Landing() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  // Magic Sliding Pill state & refs (Vercel / Supabase Style)
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0, opacity: 0 })
  const navItemsRef = React.useRef([])

  const navLinks = [
    { href: '#preview', label: 'Sản phẩm' },
    { href: '#features', label: 'Đặc quyền AI' },
    { href: '#personas', label: 'Phong cách' },
    { href: '#security', label: 'Bảo mật' },
  ]

  const handleMouseEnter = (index) => {
    const el = navItemsRef.current[index]
    if (el) {
      setIndicatorStyle({
        left: el.offsetLeft,
        width: el.offsetWidth,
        opacity: 1,
      })
    }
  }

  const handleMouseLeave = () => {
    setIndicatorStyle((prev) => ({ ...prev, opacity: 0 }))
  }

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate('/inbox')
    } else {
      navigate('/register')
    }
  }

  const handleLogin = () => {
    if (isAuthenticated) {
      navigate('/inbox')
    } else {
      navigate('/login')
    }
  }

  return (
    <div className="landing-root">
      {/* Dynamic Background Mesh & Glowing Orbs */}
      <div className="mesh-gradient-bg" />
      <div className="dot-pattern-overlay" />
      <div className="glow-orb orb-1" />
      <div className="glow-orb orb-2" />
      <div className="glow-orb orb-3" />

      {/* Magic Indicator Vercel/Supabase Navbar */}
      <header className="magic-navbar-header">
        <div className="magic-navbar-inner">
          <div className="nav-brand-area" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <Logo size="md" />
          </div>

          {/* Magic Sliding Indicator Nav Bar */}
          <nav className="magic-nav-tabs" onMouseLeave={handleMouseLeave}>
            {/* The sliding pill indicator */}
            <div
              className="magic-sliding-pill"
              style={{
                transform: `translateX(${indicatorStyle.left}px)`,
                width: `${indicatorStyle.width}px`,
                opacity: indicatorStyle.opacity,
              }}
            />

            {navLinks.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                ref={(el) => (navItemsRef.current[idx] = el)}
                onMouseEnter={() => handleMouseEnter(idx)}
                className="magic-tab-item"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="nav-actions-area">
            <ThemeToggle variant="switch" />
            <button type="button" onClick={handleLogin} className="btn-ghost-signin">
              {isAuthenticated ? 'Vào Hộp thư' : 'Đăng nhập'}
            </button>
            <button type="button" onClick={handleGetStarted} className="btn-magic-cta">
              <span>{isAuthenticated ? 'Mở App' : 'Trải nghiệm ngay'}</span>
              <ArrowRight size={13} className="cta-arrow" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="hero-section">
        {/* Top Floating Badge */}
        <div className="hero-pill-badge" onClick={handleGetStarted}>
          <span className="badge-glow-dot" />
          <span className="badge-highlight">MailPulse AI</span>
          <span className="badge-divider">•</span>
          <span>Next-Gen Intelligent Inbox</span>
          <ChevronRight size={14} className="badge-chevron" />
        </div>

        {/* Liquid Gradient Title with Golden Ratio Sizing */}
        <h1 className="hero-headline">
          The Executive <br />
          <span className="liquid-gradient-text">Email Experience.</span>
        </h1>

        <p className="hero-subtext">
          Tự động trích xuất hạn chót, việc cần làm và đề xuất phản hồi trang trọng theo đúng chuẩn mực doanh nghiệp cùng trợ lý AI.
        </p>

        {/* CTA Button Duo */}
        <div className="hero-cta-group">
          <button type="button" onClick={handleGetStarted} className="btn-liquid-primary">
            <span>Bắt đầu trải nghiệm miễn phí</span>
            <div className="btn-icon-bubble">
              <ArrowRight size={15} />
            </div>
          </button>
          <a href="#preview" className="btn-soft-secondary">
            <span>Xem không gian làm việc</span>
          </a>
        </div>

        {/* Soft Trust Badges */}
        <div className="trust-cloud">
          <div className="trust-bubble">
            <Shield size={14} className="icon-emerald" />
            <span>Google OAuth 2.0 Verified</span>
          </div>
          <div className="trust-bubble">
            <CheckCircle2 size={14} className="icon-emerald" />
            <span>Xác nhận trước khi gửi (Human-in-the-loop)</span>
          </div>
          <div className="trust-bubble">
            <Zap size={14} className="icon-amber" />
            <span>Đồng bộ vi sai siêu tiết kiệm tài nguyên</span>
          </div>
        </div>

        {/* Ultra-Premium 16:9 Cinematic Visual Showcase */}
        <div id="preview" className="showcase-outer">
          {/* Floating Accent Hologram Cards */}
          <div className="floating-card float-left">
            <div className="float-icon-box bg-purple-tint">
              <Sparkles size={18} color="#6366f1" />
            </div>
            <div>
              <div className="float-title">AI Đã phát hiện Hạn chót</div>
              <div className="float-desc">Nộp báo cáo DACS2 trước 17:00 hôm nay</div>
            </div>
          </div>

          <div className="floating-card float-right">
            <div className="float-icon-box bg-emerald-tint">
              <Check size={18} color="#10b981" />
            </div>
            <div>
              <div className="float-title">Duyệt Bản nháp Executive</div>
              <div className="float-desc">Xưng hô Kính gửi Quý Thầy/Cô trang trọng</div>
            </div>
          </div>

          {/* Cinematic Container with High-Res 3D Visual Asset */}
          <div className="cinematic-showcase-box">
            <div className="cinematic-glow-backdrop" />
            <div className="cinematic-card-wrapper">
              <img
                src="/assets/mailpulse-isometric-hero.jpg"
                alt="MailPulse AI Ultra-Premium 3D Isometric Workspace"
                className="cinematic-image"
              />

              {/* Luminous interactive feature pins */}
              <div className="feature-pin pin-deadline">
                <span className="pin-beacon beacon-amber" />
                <span className="pin-tag">
                  <Clock size={12} /> Hạn chót: 27/10
                </span>
              </div>

              <div className="feature-pin pin-summary">
                <span className="pin-beacon" />
                <span className="pin-tag">
                  <Sparkles size={12} /> AI Insight & Tóm tắt
                </span>
              </div>

              <div className="feature-pin pin-personas">
                <span className="pin-beacon beacon-purple" />
                <span className="pin-tag">
                  <Bot size={12} /> Smart Reply 1 chạm
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Feature Section: Soft Bento Clouds */}
      <section id="features" className="features-cloud-section">
        <div className="content-container">
          <div className="section-title-block">
            <span className="pill-eyebrow">ĐẶC QUYỀN DOANH NGHIỆP</span>
            <h2 className="title-large">
              Giải phóng thời gian với <br />
              <span className="liquid-gradient-text">trí tuệ nhân tạo chuyên sâu</span>
            </h2>
            <p className="desc-large">
              Được thiết kế tinh gọn, sang trọng và chuẩn mực. Từng tính năng đều được tối ưu hóa cho công việc thực tế của giới quản lý.
            </p>
          </div>

          <div className="bento-cloud-grid">
            {/* Bento 1: AI Insight */}
            <div className="bento-bubble-card bento-wide">
              <div className="bento-icon-halo">
                <Sparkles size={24} />
              </div>
              <h3>Bóc tách Công việc & Hạn chót Thông minh</h3>
              <p>
                Không còn nỗi sợ bỏ quên công việc giữa hàng trăm luồng email mỗi ngày.
                Hệ thống tự động nhận diện ngày giờ bàn giao và phân loại hành động cần làm vào một bảng quản trị tập trung.
              </p>
              <div className="feature-soft-tag">
                <CheckCircle2 size={13} color="#10b981" />
                <span>Không bỏ sót bất kỳ deadline quan trọng nào</span>
              </div>
            </div>

            {/* Bento 2: Personas */}
            <div id="personas" className="bento-bubble-card">
              <div className="bento-icon-halo">
                <Bot size={24} />
              </div>
              <h3>Phong cách Thư tín (Personas)</h3>
              <p>
                Định hình ngữ điệu phù hợp với từng đối tượng: Trang trọng với cấp trên, lịch thiệp với đối tác lớn, hoặc nhanh gọn khi trao đổi nội bộ.
              </p>
              <div className="feature-soft-tag">
                <Star size={13} color="#f59e0b" />
                <span>Gìn giữ tôn ti trật tự văn phòng</span>
              </div>
            </div>

            {/* Bento 3: Multi-Account */}
            <div className="bento-bubble-card">
              <div className="bento-icon-halo">
                <Layers size={24} />
              </div>
              <h3>Hợp nhất Đa hòm thư Gmail</h3>
              <p>
                Gom tất cả tài khoản Google cá nhân, công việc và trường học về một giao diện duy nhất mà không cần chuyển đổi tài khoản rườm rà.
              </p>
              <div className="feature-soft-tag">
                <Mail size={13} color="#6366f1" />
                <span>Hộp thư đến hợp nhất (Unified Inbox)</span>
              </div>
            </div>

            {/* Bento 4: Safety */}
            <div id="security" className="bento-bubble-card bento-wide">
              <div className="bento-icon-halo">
                <Shield size={24} />
              </div>
              <h3>Kiểm soát Tuyệt đối: Con người duyệt cuối cùng</h3>
              <p>
                Chúng tôi hiểu sâu sắc giá trị pháp lý và tính trang trọng của email.
                MailPulse AI không bao giờ tự ý gửi thư nếu chưa có sự bấm nút phê duyệt trực tiếp từ bạn.
              </p>
              <div className="feature-soft-tag">
                <Lock size={13} color="#0284c7" />
                <span>Chuẩn ủy quyền bảo mật Google OAuth 2.0</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Floating CTA Banner */}
      <section className="floating-cta-section">
        <div className="floating-cta-card">
          <div className="cta-glow-backdrop" />
          <h2 className="cta-headline">
            Trải nghiệm hộp thư thông minh <br />
            với phong thái <span className="liquid-gradient-text">hoàn toàn mới</span>
          </h2>
          <p className="cta-subheadline">
            Gia nhập cộng đồng người dùng chuyên nghiệp. Xử lý email nhanh hơn, chuẩn mực hơn và không bao giờ trễ hạn.
          </p>
          <div className="cta-actions-wrap">
            <button type="button" onClick={handleGetStarted} className="btn-liquid-primary">
              <span>Bắt đầu sử dụng ngay</span>
              <div className="btn-icon-bubble">
                <ArrowRight size={15} />
              </div>
            </button>
            <button type="button" onClick={handleLogin} className="btn-soft-secondary">
              <span>Đăng nhập hệ thống</span>
            </button>
          </div>
        </div>
      </section>

      {/* Soft Footer */}
      <footer className="soft-footer">
        <div className="footer-wrap">
          <div className="footer-col-main">
            <Logo size={24} />
            <p className="footer-lead">
              Hệ thống Quản trị Hộp thư Thông minh & Trợ lý Soạn thảo Thư tín Doanh nghiệp.
            </p>
            <span className="footer-legal">
              © 2026 MailPulse AI • Đề tài DACS2 - Đại học Công nghệ Thông tin & Truyền thông Việt - Hàn (VKU).
            </span>
          </div>

          <div className="footer-links-grid">
            <div className="links-col">
              <h4>Sản phẩm</h4>
              <a href="#features">Đặc quyền</a>
              <a href="#preview">Giao diện</a>
              <a href="#personas">Phong cách AI</a>
            </div>
            <div className="links-col">
              <h4>Hệ thống</h4>
              <span onClick={() => navigate('/login')}>Đăng nhập</span>
              <span onClick={() => navigate('/register')}>Tạo tài khoản</span>
              <span onClick={() => navigate('/inbox')}>Hộp thư đến</span>
            </div>
            <div className="links-col">
              <h4>Bảo mật</h4>
              <span>Chính sách quyền riêng tư</span>
              <span>Google API Disclosure</span>
              <span>Điều khoản sử dụng</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Luxury Cinematic Styling CSS */}
      <style>{`
        .landing-root {
          min-height: 100vh;
          background-color: var(--bg-app);
          color: var(--text-primary);
          overflow-x: hidden;
          position: relative;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        }

        /* Ambient Dynamic Mesh Background */
        .mesh-gradient-bg {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 1000px;
          background: radial-gradient(circle at 50% -10%, rgba(99, 102, 241, 0.16) 0%, rgba(14, 165, 233, 0.12) 35%, rgba(248, 250, 252, 0) 80%);
          pointer-events: none;
          z-index: 0;
        }
        :root[data-theme="dark"] .mesh-gradient-bg {
          background: radial-gradient(circle at 50% -10%, rgba(99, 102, 241, 0.22) 0%, rgba(14, 165, 233, 0.15) 35%, rgba(8, 12, 20, 0) 80%);
        }

        .dot-pattern-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 1100px;
          background-image: radial-gradient(rgba(99, 102, 241, 0.16) 1.2px, transparent 1.2px);
          background-size: 32px 32px;
          opacity: 0.7;
          pointer-events: none;
          z-index: 0;
        }

        .glow-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(150px);
          pointer-events: none;
          z-index: 0;
        }
        .orb-1 {
          top: -140px;
          left: 12%;
          width: 580px;
          height: 580px;
          background: rgba(99, 102, 241, 0.22);
        }
        .orb-2 {
          top: 60px;
          right: 8%;
          width: 620px;
          height: 620px;
          background: rgba(14, 165, 233, 0.2);
        }
        .orb-3 {
          top: 850px;
          left: 30%;
          width: 650px;
          height: 650px;
          background: rgba(168, 85, 247, 0.14);
        }

        /* Magic Indicator Vercel/Supabase Navbar */
        .magic-navbar-header {
          position: sticky;
          top: 0;
          left: 0;
          right: 0;
          z-index: 100;
          width: 100%;
          background: rgba(255, 255, 255, 0.82);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border-bottom: 1px solid rgba(0, 0, 0, 0.06);
          transition: background-color 0.25s ease, border-color 0.25s ease;
        }
        :root[data-theme="dark"] .magic-navbar-header {
          background: rgba(8, 12, 20, 0.82);
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .magic-navbar-inner {
          max-width: 1220px;
          margin: 0 auto;
          height: 64px;
          padding: 0 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .nav-brand-area {
          cursor: pointer;
          display: flex;
          align-items: center;
          transition: transform 0.2s ease;
        }
        .nav-brand-area:hover {
          transform: scale(1.02);
        }

        /* Magic Sliding Pill Bar */
        .magic-nav-tabs {
          position: relative;
          display: flex;
          align-items: center;
          background: rgba(99, 102, 241, 0.04);
          border: 1px solid rgba(99, 102, 241, 0.1);
          border-radius: 9999px;
          padding: 4px;
        }
        :root[data-theme="dark"] .magic-nav-tabs {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .magic-sliding-pill {
          position: absolute;
          top: 4px;
          bottom: 4px;
          left: 0;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.95);
          box-shadow: 0 2px 10px rgba(79, 70, 229, 0.15), 0 0 0 1px rgba(99, 102, 241, 0.2);
          pointer-events: none;
          transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1),
                      width 0.24s cubic-bezier(0.16, 1, 0.3, 1),
                      opacity 0.18s ease;
        }
        :root[data-theme="dark"] .magic-sliding-pill {
          background: rgba(30, 41, 59, 0.9);
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.15);
        }

        .magic-tab-item {
          position: relative;
          z-index: 2;
          padding: 6px 18px;
          border-radius: 9999px;
          font-size: 13.5px;
          font-weight: 500;
          color: var(--text-muted);
          text-decoration: none;
          white-space: nowrap;
          transition: color 0.18s ease;
        }
        .magic-tab-item:hover {
          color: var(--text-primary);
        }

        .nav-actions-area {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .btn-ghost-signin {
          padding: 8px 16px;
          font-size: 13.5px;
          font-weight: 600;
          border-radius: 9999px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .btn-ghost-signin:hover {
          color: var(--text-primary);
          background: rgba(99, 102, 241, 0.08);
        }

        .btn-magic-cta {
          padding: 8px 18px;
          font-size: 13.5px;
          font-weight: 600;
          border-radius: 9999px;
          border: none;
          background: linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #0284c7 100%);
          color: #ffffff;
          display: flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(79, 70, 229, 0.35);
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .btn-magic-cta:hover {
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(79, 70, 229, 0.48);
        }
        .cta-arrow {
          transition: transform 0.2s ease;
        }
        .btn-magic-cta:hover .cta-arrow {
          transform: translateX(2px);
        }

        /* Hero Section */
        .hero-section {
          position: relative;
          z-index: 1;
          padding: 70px 24px 60px;
          text-align: center;
        }

        /* Pill Badge */
        .hero-pill-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 18px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.9);
          border: 1px solid rgba(99, 102, 241, 0.25);
          box-shadow: 0 4px 14px rgba(99, 102, 241, 0.1);
          font-size: 13.5px;
          color: var(--text-secondary);
          margin-bottom: 28px;
          cursor: pointer;
          transition: all 0.25s ease;
        }
        :root[data-theme="dark"] .hero-pill-badge {
          background: rgba(15, 23, 42, 0.85);
        }
        .hero-pill-badge:hover {
          transform: translateY(-2px);
          border-color: #6366f1;
          box-shadow: 0 8px 24px rgba(99, 102, 241, 0.22);
        }
        .badge-glow-dot {
          width: 7.5px;
          height: 7.5px;
          border-radius: 50%;
          background: #10b981;
          box-shadow: 0 0 10px #10b981;
        }
        .badge-highlight {
          font-weight: 700;
          color: #4f46e5;
        }
        .badge-divider {
          color: var(--border-default);
        }
        .badge-chevron {
          opacity: 0.5;
        }

        /* Golden Ratio Typography */
        .hero-headline {
          font-size: 64px;
          font-weight: 850;
          line-height: 1.12;
          letter-spacing: -0.04em;
          color: var(--text-primary);
          margin: 0 0 24px 0;
          max-width: 920px;
          margin-left: auto;
          margin-right: auto;
        }
        .liquid-gradient-text {
          background: linear-gradient(135deg, #3730a3 0%, #4f46e5 30%, #7c3aed 60%, #0284c7 90%, #06b6d4 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          display: inline-block;
        }

        .hero-subtext {
          font-size: 19px;
          line-height: 1.65;
          color: var(--text-muted);
          max-width: 700px;
          margin: 0 auto 38px;
          font-weight: 400;
        }

        /* CTA Buttons */
        .hero-cta-group {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          margin-bottom: 38px;
        }
        .btn-liquid-primary {
          padding: 8px 10px 8px 26px;
          font-size: 15.5px;
          font-weight: 600;
          border-radius: 9999px;
          border: none;
          background: linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #0284c7 100%);
          color: #ffffff;
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          box-shadow: 0 12px 32px rgba(79, 70, 229, 0.4);
          transition: all 0.25s ease;
        }
        .btn-liquid-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 16px 40px rgba(79, 70, 229, 0.5);
        }
        .btn-icon-bubble {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.22);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .btn-soft-secondary {
          padding: 14px 28px;
          font-size: 15px;
          font-weight: 600;
          border-radius: 9999px;
          border: 1px solid rgba(99, 102, 241, 0.22);
          background: rgba(255, 255, 255, 0.75);
          backdrop-filter: blur(12px);
          color: var(--text-secondary);
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        :root[data-theme="dark"] .btn-soft-secondary {
          background: rgba(15, 23, 42, 0.75);
        }
        .btn-soft-secondary:hover {
          background: rgba(255, 255, 255, 0.95);
          border-color: #6366f1;
          color: var(--text-primary);
          transform: translateY(-1px);
        }

        /* Trust Badges Cloud */
        .trust-cloud {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          margin-bottom: 60px;
          flex-wrap: wrap;
        }
        .trust-bubble {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 8px 16px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.65);
          border: 1px solid rgba(0, 0, 0, 0.06);
          font-size: 13.5px;
          color: var(--text-muted);
        }
        :root[data-theme="dark"] .trust-bubble {
          background: rgba(15, 23, 42, 0.55);
          border-color: rgba(255, 255, 255, 0.08);
        }
        .icon-emerald { color: #10b981; }
        .icon-amber { color: #f59e0b; }

        /* Cinematic 16:9 3D Visual Asset Showcase */
        .showcase-outer {
          position: relative;
          max-width: 1080px;
          margin: 0 auto;
        }

        /* Floating Accent Cards */
        .floating-card {
          position: absolute;
          z-index: 20;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(99, 102, 241, 0.22);
          border-radius: 22px;
          padding: 14px 20px;
          display: flex;
          align-items: center;
          gap: 14px;
          box-shadow: 0 24px 48px -12px rgba(79, 70, 229, 0.24);
          text-align: left;
          animation: floatSlow 4.5s ease-in-out infinite alternate;
        }
        :root[data-theme="dark"] .floating-card {
          background: rgba(15, 23, 42, 0.95);
          box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.6);
        }
        .float-left {
          top: -24px;
          left: -20px;
        }
        .float-right {
          bottom: 30px;
          right: -20px;
          animation-delay: -2.2s;
        }
        @keyframes floatSlow {
          0% { transform: translateY(0px); }
          100% { transform: translateY(-12px); }
        }
        .float-icon-box {
          width: 42px;
          height: 42px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .bg-purple-tint { background: rgba(99, 102, 241, 0.14); }
        .bg-emerald-tint { background: rgba(16, 185, 129, 0.14); }
        .float-title {
          font-size: 13.5px;
          font-weight: 700;
          color: var(--text-primary);
        }
        .float-desc {
          font-size: 12px;
          color: var(--text-muted);
        }

        /* Cinematic Visual Box */
        .cinematic-showcase-box {
          position: relative;
          border-radius: 32px;
        }
        .cinematic-glow-backdrop {
          position: absolute;
          inset: -4px;
          background: linear-gradient(135deg, rgba(79, 70, 229, 0.4) 0%, rgba(14, 165, 233, 0.35) 50%, rgba(168, 85, 247, 0.25) 100%);
          filter: blur(36px);
          border-radius: 36px;
          z-index: 1;
          opacity: 0.85;
        }
        .cinematic-card-wrapper {
          position: relative;
          z-index: 2;
          border-radius: 28px;
          overflow: hidden;
          background: #090d16;
          border: 1px solid rgba(255, 255, 255, 0.6);
          box-shadow: 0 35px 80px -15px rgba(79, 70, 229, 0.3), 0 0 0 1px rgba(99, 102, 241, 0.2);
          transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.4s ease;
        }
        .cinematic-card-wrapper:hover {
          transform: translateY(-4px) scale(1.008);
          box-shadow: 0 45px 95px -18px rgba(79, 70, 229, 0.4), 0 0 0 1px rgba(99, 102, 241, 0.35);
        }
        .cinematic-image {
          width: 100%;
          height: auto;
          display: block;
          aspect-ratio: 16 / 9;
          object-fit: cover;
        }

        /* Luminous Interactive Feature Pins */
        .feature-pin {
          position: absolute;
          z-index: 10;
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: transform 0.2s ease;
        }
        .feature-pin:hover {
          transform: scale(1.05);
        }
        .pin-summary {
          top: 38%;
          right: 17%;
        }
        .pin-deadline {
          top: 24%;
          right: 26%;
        }
        .pin-personas {
          bottom: 11%;
          right: 28%;
        }
        .pin-beacon {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #06b6d4;
          box-shadow: 0 0 12px #06b6d4, 0 0 24px #06b6d4;
          animation: beaconPulse 2s infinite;
        }
        .beacon-amber {
          background: #f59e0b;
          box-shadow: 0 0 12px #f59e0b, 0 0 24px #f59e0b;
        }
        .beacon-purple {
          background: #a855f7;
          box-shadow: 0 0 12px #a855f7, 0 0 24px #a855f7;
        }
        @keyframes beaconPulse {
          0% { transform: scale(0.9); opacity: 0.8; }
          50% { transform: scale(1.3); opacity: 1; }
          100% { transform: scale(0.9); opacity: 0.8; }
        }
        .pin-tag {
          background: rgba(15, 23, 42, 0.85);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #ffffff;
          font-size: 11.5px;
          font-weight: 600;
          padding: 4px 10px;
          border-radius: 9999px;
          display: flex;
          align-items: center;
          gap: 5px;
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.4);
        }

        /* Features Section */
        .features-cloud-section {
          padding: 110px 24px;
          position: relative;
          z-index: 1;
        }
        .content-container {
          max-width: 1080px;
          margin: 0 auto;
        }
        .section-title-block {
          text-align: center;
          max-width: 680px;
          margin: 0 auto 60px;
        }
        .pill-eyebrow {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.12em;
          color: #4f46e5;
          background: rgba(99, 102, 241, 0.08);
          padding: 6px 16px;
          border-radius: 9999px;
          display: inline-block;
          margin-bottom: 16px;
        }
        .title-large {
          font-size: 42px;
          font-weight: 850;
          letter-spacing: -0.03em;
          color: var(--text-primary);
          margin: 0 0 18px 0;
          line-height: 1.2;
        }
        .desc-large {
          font-size: 17px;
          color: var(--text-muted);
          line-height: 1.6;
          margin: 0;
        }

        .bento-cloud-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 26px;
        }
        .bento-bubble-card {
          background: var(--bg-surface);
          border: 1px solid rgba(99, 102, 241, 0.14);
          border-radius: 30px;
          padding: 38px 32px;
          display: flex;
          flex-direction: column;
          position: relative;
          box-shadow: 0 16px 36px -10px rgba(0, 0, 0, 0.04);
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .bento-bubble-card:hover {
          transform: translateY(-5px);
          border-color: rgba(99, 102, 241, 0.38);
          box-shadow: 0 28px 56px -14px rgba(79, 70, 229, 0.18);
        }
        .bento-wide {
          grid-column: span 2;
        }
        .bento-icon-halo {
          width: 56px;
          height: 56px;
          border-radius: 20px;
          background: linear-gradient(135deg, rgba(79, 70, 229, 0.14) 0%, rgba(14, 165, 233, 0.14) 100%);
          color: #4f46e5;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 24px;
        }
        .bento-bubble-card h3 {
          font-size: 21px;
          font-weight: 700;
          color: var(--text-primary);
          margin: 0 0 12px 0;
          letter-spacing: -0.015em;
        }
        .bento-bubble-card p {
          font-size: 15px;
          line-height: 1.6;
          color: var(--text-muted);
          margin: 0 0 24px 0;
          flex: 1;
        }
        .feature-soft-tag {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary);
          background: var(--bg-surface-subtle);
          padding: 8px 16px;
          border-radius: 9999px;
          border: 1px solid var(--border-subtle);
          width: fit-content;
        }

        /* Floating CTA Banner */
        .floating-cta-section {
          padding: 0 24px 110px;
        }
        .floating-cta-card {
          max-width: 1000px;
          margin: 0 auto;
          background: linear-gradient(135deg, rgba(79, 70, 229, 0.08) 0%, rgba(14, 165, 233, 0.08) 100%);
          border: 1px solid rgba(99, 102, 241, 0.28);
          border-radius: 40px;
          padding: 75px 44px;
          text-align: center;
          position: relative;
          overflow: hidden;
          box-shadow: 0 28px 70px -18px rgba(79, 70, 229, 0.15);
        }
        .cta-headline {
          font-size: 44px;
          font-weight: 850;
          color: var(--text-primary);
          margin: 0 0 18px 0;
          letter-spacing: -0.03em;
          line-height: 1.25;
        }
        .cta-subheadline {
          font-size: 17.5px;
          color: var(--text-muted);
          max-width: 600px;
          margin: 0 auto 36px;
          line-height: 1.6;
        }
        .cta-actions-wrap {
          display: flex;
          justify-content: center;
          gap: 18px;
          flex-wrap: wrap;
        }

        /* Soft Footer */
        .soft-footer {
          border-top: 1px solid var(--border-subtle);
          padding: 80px 24px 50px;
          background: var(--bg-surface);
        }
        .footer-wrap {
          max-width: 1080px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          gap: 50px;
          flex-wrap: wrap;
        }
        .footer-col-main {
          max-width: 390px;
        }
        .footer-lead {
          font-size: 14.5px;
          line-height: 1.6;
          color: var(--text-muted);
          margin: 18px 0 22px;
        }
        .footer-legal {
          font-size: 12.5px;
          color: var(--text-dim);
        }

        .footer-links-grid {
          display: flex;
          gap: 65px;
        }
        .links-col {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .links-col h4 {
          font-size: 13px;
          font-weight: 700;
          color: var(--text-primary);
          margin: 0 0 6px 0;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }
        .links-col a, .links-col span {
          font-size: 14px;
          color: var(--text-muted);
          text-decoration: none;
          cursor: pointer;
          transition: color 0.2s;
        }
        .links-col a:hover, .links-col span:hover {
          color: #4f46e5;
        }

        /* Responsive */
        @media (max-width: 900px) {
          .nav-menu { display: none; }
          .hero-headline { font-size: 44px; }
          .bento-cloud-grid { grid-template-columns: 1fr; }
          .bento-wide { grid-column: span 1; }
          .floating-card { display: none; }
          .feature-pin { display: none; }
        }
      `}</style>
    </div>
  )
}
