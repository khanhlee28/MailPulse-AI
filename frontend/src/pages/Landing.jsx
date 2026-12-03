import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '@fontsource-variable/archivo/wdth.css'
import { useAuth } from '../hooks/useAuth'
import './Landing.css'

// Kết quả MailPulse rút ra từ thư mẫu; mỗi hàng gắn với một cụm chữ trong thư.
const ROWS = [
  { key: 'task', label: 'Việc cần làm', value: 'Nộp báo cáo DACS2 kèm slide', delay: 0.9 },
  { key: 'due1', label: 'Hạn chót', value: 'Thứ Sáu, 17:00', delay: 1.05 },
  { key: 'reply', label: 'Cần trả lời', value: 'Có. Bản nháp đã soạn, chưa gửi', delay: 1.2 },
  { key: 'due2', label: 'Hạn chót phụ', value: 'Thứ Tư, nếu cần xin gia hạn', delay: 1.35 },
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
      </header>

      <main>
        <section className="mp-wrap mp-hero">
          <div className="mp-grid">
            <h1 className="mp-h1">Đọc thư giúp bạn. Ghi lại hạn chót.</h1>
          </div>

          <div className="mp-grid mp-hero-row">
            <div className="mp-hero-copy">
              <p className="mp-lead">
                MailPulse kết nối với các tài khoản Gmail của bạn, tìm hạn chót và việc cần làm trong từng thư, rồi soạn
                sẵn bản nháp trả lời. Thư chỉ được gửi khi bạn đồng ý.
              </p>
              <div className="mp-cta">
                <button type="button" className="mp-btn mp-btn--red" onClick={openApp}>Dùng thử bản demo</button>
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
              <div className="mp-conv-bar">Thư đến <span>Cô Lan, Nhắc nộp báo cáo DACS2</span></div>
              <div className="mp-mail">
                <p>Chào em,</p>
                <p>
                  Nhóm em nhớ {mark('task', 0.3, 'nộp báo cáo đồ án DACS2')} {mark('due1', 0.5, 'trước 17:00 thứ Sáu')} nhé.
                  Nhớ kèm file slide và {mark('reply', 0.7, 'gửi lại cô xác nhận đã nhận')}.
                </p>
                <p>Nếu cần gia hạn thì {mark('due2', 0.9, 'báo cô trước thứ Tư')}.</p>
              </div>

              <table className="mp-table">
                <caption>MailPulse rút ra</caption>
                <tbody>
                  {ROWS.map((r, i) => (
                    <tr
                      key={r.key}
                      className={`mp-row${active === r.key ? ' is-active' : ''}`}
                      style={{ '--d': `${r.delay}s` }}
                      tabIndex={0}
                      onMouseEnter={() => setActive(r.key)}
                      onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(r.key)}
                      onBlur={() => setActive(null)}
                    >
                      <th scope="row">{i + 1}</th>
                      <td className="k">{r.label}</td>
                      <td className="v">{r.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <figcaption className="mp-caption">Ví dụ minh họa: một thư mẫu và bảng MailPulse tạo ra từ thư đó.</figcaption>
            </figure>
          </div>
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
            <button type="button" className="mp-btn mp-btn--red" onClick={openApp}>Dùng thử bản demo</button>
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
