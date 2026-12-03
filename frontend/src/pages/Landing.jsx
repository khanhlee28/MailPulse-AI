import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '@fontsource-variable/archivo/wdth.css'
import { useAuth } from '../hooks/useAuth'
import './Landing.css'

// Bảng MailPulse tạo ra từ thư mẫu; hàng có `key` gắn với một cụm chữ trong thư.
const ROWS = [
  { label: 'Phân loại', value: 'Dự án và báo cáo', delay: 0.8 },
  { label: 'Ưu tiên', value: 'Cao, có hạn chót trong tuần', delay: 0.9 },
  { key: 'task', label: 'Việc cần làm', value: 'Gửi bản cập nhật tiến độ dự án', delay: 1.0 },
  { key: 'due', label: 'Hạn chót', value: 'Thứ Năm, 16:00', delay: 1.1 },
  { key: 'meet', label: 'Lịch họp', value: 'Thứ Hai, 9:00, phòng B2', delay: 1.2 },
  { key: 'reply', label: 'Cần trả lời', value: 'Có. Bản nháp đã soạn, chưa gửi', delay: 1.3 },
]

const STEPS = [
  { n: '1', title: 'Kết nối Gmail', text: 'Đăng nhập bằng Google và thêm các tài khoản của bạn: công việc, nhóm, cá nhân. Thư của tất cả hiện chung một danh sách.' },
  { n: '2', title: 'Đọc và ghi chú', text: 'MailPulse phân loại từng thư, tóm tắt, gắn mức ưu tiên, rồi ghi hạn chót và việc cần làm vào danh sách riêng.' },
  { n: '3', title: 'Bạn duyệt rồi mới gửi', text: 'Bản nháp do AI soạn theo giọng văn bạn chọn. Thư chỉ được gửi sau khi bạn đọc, sửa nếu cần và bấm xác nhận.' },
]

const FEATURES = [
  { name: 'Hộp thư chung', note: 'Nhiều tài khoản Gmail', text: 'Xem thư của mọi tài khoản trong một danh sách, lọc theo từng tài khoản khi cần.' },
  { name: 'Phân loại và ưu tiên', note: 'Hạn chót, dự án, họp, giao dịch', text: 'Mỗi thư được xếp vào một nhóm và có mức ưu tiên, để biết nên đọc thư nào trước.' },
  { name: 'Việc và hạn chót', note: 'Gom từ nội dung thư', text: 'Việc và ngày giờ tìm thấy trong thư được tách thành danh sách, sắp theo thời gian.' },
  { name: 'Thư nháp theo giọng văn', note: 'Trang trọng, thân thiện, ngắn gọn', text: 'Chọn giọng văn phù hợp với người nhận. Bản nháp luôn chờ bạn xác nhận.' },
  { name: 'Tìm kiếm', note: 'Trong tất cả hộp thư', text: 'Tìm thư theo từ khóa hoặc theo nhóm mà không cần mở từng tài khoản.' },
]

export default function Landing() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [active, setActive] = useState(null)

  const openApp = () => navigate(isAuthenticated ? '/inbox' : '/register')
  const openLogin = () => navigate(isAuthenticated ? '/inbox' : '/login')

  const mark = (key, delay, children) => (
    <span
      className={`mp-mark${active === key ? ' is-active' : ''}`}
      style={{ '--d': `${delay}s` }}
      onMouseEnter={() => setActive(key)}
      onMouseLeave={() => setActive(null)}
    >
      {children}
    </span>
  )

  return (
    <div className="mp-landing">
      <header className="mp-mast">
        <div className="mp-wrap mp-mast-in">
          <span className="mp-word">MailPulse<i>.</i></span>
          <nav className="mp-nav" aria-label="Điều hướng chính">
            <a href="#cach-lam-viec">Cách làm việc</a>
            <a href="#chuc-nang">Chức năng</a>
            <a href="#du-lieu">Dữ liệu của bạn</a>
          </nav>
          <div className="mp-mast-end">
            <button type="button" className="mp-text-btn" onClick={openLogin}>
              {isAuthenticated ? 'Vào hộp thư' : 'Đăng nhập'}
            </button>
            <button type="button" className="mp-btn mp-btn--sm" onClick={openApp}>
              {isAuthenticated ? 'Mở ứng dụng' : 'Dùng thử bản demo'}
            </button>
          </div>
        </div>
        <svg className="mp-pulse" viewBox="0 0 112 28" aria-hidden="true">
          <rect width="112" height="28" fill="var(--mp-paper)" />
          <path d="M0 14 H30 L38 3 L50 25 L58 10 L64 14 H112" fill="none" stroke="var(--mp-accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </header>

      <main>
        <section className="mp-wrap mp-hero">
          <div className="mp-hero-copy">
            <h1 className="mp-h1">Biết hôm nay cần làm gì, ngay từ hộp thư.</h1>
            <p className="mp-lead">
              MailPulse gom thư từ nhiều tài khoản Gmail, tìm hạn chót và việc cần làm trong từng thư, rồi soạn sẵn bản
              nháp trả lời. AI chạy trên máy của bạn, và thư chỉ được gửi khi bạn đồng ý.
            </p>
            <div className="mp-cta">
              <button type="button" className="mp-btn mp-btn--accent" onClick={openApp}>Dùng thử bản demo</button>
              <button
                type="button"
                className="mp-text-btn"
                onClick={() => document.getElementById('cach-lam-viec')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Xem cách làm việc
              </button>
            </div>
          </div>

          <figure className="mp-conv">
            <div className="mp-conv-bar"><strong>Gmail công việc</strong><span>Phòng Kế hoạch, 08:12</span></div>
            <div className="mp-mail">
              <p className="mp-subject">Họp rà soát tiến độ dự án</p>
              <p>
                Chào anh chị, nhờ anh chị {mark('task', 0.3, 'gửi bản cập nhật tiến độ dự án')} {mark('due', 0.45, 'trước 16:00 thứ Năm')}.
                Buổi {mark('meet', 0.6, 'họp rà soát diễn ra 9:00 thứ Hai tại phòng B2')}. Xin {mark('reply', 0.75, 'phản hồi xác nhận tham dự')} giúp phòng.
              </p>
            </div>

            <table className="mp-table">
              <caption>MailPulse rút ra</caption>
              <tbody>
                {ROWS.map((r) => (
                  <tr
                    key={r.label}
                    className={`mp-row${r.key ? ' is-link' : ''}${active && active === r.key ? ' is-active' : ''}`}
                    style={{ '--d': `${r.delay}s` }}
                    tabIndex={r.key ? 0 : undefined}
                    onMouseEnter={() => r.key && setActive(r.key)}
                    onMouseLeave={() => r.key && setActive(null)}
                    onFocus={() => r.key && setActive(r.key)}
                    onBlur={() => r.key && setActive(null)}
                  >
                    <td className="k">{r.label}</td>
                    <td className="v">{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <figcaption className="mp-caption">Ví dụ minh họa: một thư mẫu và bảng MailPulse tạo ra từ thư đó.</figcaption>
          </figure>
        </section>

        <section id="cach-lam-viec" className="mp-wrap mp-part">
          <h2 className="mp-h2">Ba bước, bạn giữ quyền quyết định</h2>
          <ol className="mp-steps">
            {STEPS.map((s) => (
              <li key={s.n} className="mp-step">
                <div className="mp-step-n">{s.n}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="chuc-nang" className="mp-wrap mp-part">
          <h2 className="mp-h2">Chức năng</h2>
          <ul className="mp-feats">
            {FEATURES.map((f) => (
              <li key={f.name} className="mp-feat">
                <h3 className="mp-feat-name">{f.name}</h3>
                <p className="mp-feat-note">{f.note}</p>
                <p className="mp-feat-text">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="du-lieu" className="mp-dark">
          <div className="mp-wrap mp-part">
            <h2 className="mp-h2">Dữ liệu của bạn</h2>
            <div className="mp-grid mp-priv">
              <ul className="mp-facts">
                <li>
                  <strong>AI chạy trên máy của bạn.</strong>
                  <span>Phân tích và soạn thư dùng mô hình chạy cục bộ (Ollama), nên nội dung email không được gửi cho nhà cung cấp AI bên thứ ba.</span>
                </li>
                <li>
                  <strong>Không có thư nào tự gửi đi.</strong>
                  <span>Mọi bản nháp đều chờ bạn xác nhận.</span>
                </li>
              </ul>
              <div className="mp-notice">
                <h3>Đây là bản demo của đồ án</h3>
                <p>Google OAuth đang ở chế độ thử nghiệm và chỉ dùng tài khoản thử. Ứng dụng chưa mở cho người dùng công khai.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mp-wrap mp-last">
          <p>Thử với một hộp thư Gmail thử nghiệm.</p>
          <div className="mp-cta" style={{ marginTop: 0 }}>
            <button type="button" className="mp-btn mp-btn--accent" onClick={openApp}>Dùng thử bản demo</button>
            <button type="button" className="mp-text-btn" onClick={openLogin}>Tôi đã có tài khoản</button>
          </div>
        </section>
      </main>

      <footer className="mp-foot">
        <div className="mp-wrap mp-foot-in">
          <span className="mp-word" style={{ color: 'var(--mp-ink)' }}>MailPulse<i>.</i></span>
          <span>Đồ án cơ sở 2</span>
          <nav aria-label="Liên kết cuối trang">
            <button type="button" onClick={() => navigate('/login')}>Đăng nhập</button>
            <button type="button" onClick={() => navigate('/register')}>Tạo tài khoản</button>
            <button type="button" onClick={() => navigate('/inbox')}>Hộp thư</button>
          </nav>
        </div>
      </footer>
    </div>
  )
}
