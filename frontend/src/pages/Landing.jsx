import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '@fontsource-variable/newsreader/opsz.css'
import '@fontsource-variable/newsreader/opsz-italic.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import { useAuth } from '../hooks/useAuth'
import './Landing.css'

// Các ghi chú MailPulse tạo ra cho thư mẫu; số thứ tự khớp với số nhỏ trong thư.
const NOTES = [
  { key: 'task', kind: 'Việc cần làm', text: 'Nộp báo cáo DACS2 kèm slide.', delay: 0.9 },
  { key: 'due1', kind: 'Hạn chót', text: 'Thứ Sáu, 17:00.', delay: 1.1 },
  { key: 'reply', kind: 'Cần trả lời', text: 'Có. Bản nháp đã soạn sẵn, chưa gửi.', delay: 1.3 },
  { key: 'due2', kind: 'Hạn chót phụ', text: 'Thứ Tư, nếu cần xin gia hạn.', delay: 1.5 },
]

const STEPS = [
  { n: 'I', title: 'Kết nối Gmail', text: 'Đăng nhập bằng Google và thêm các tài khoản của bạn: công việc, nhóm, cá nhân. Thư của tất cả hiện chung một danh sách.' },
  { n: 'II', title: 'Đọc và ghi chú', text: 'MailPulse phân loại từng thư, tóm tắt, gắn mức ưu tiên, rồi ghi hạn chót và việc cần làm vào danh sách riêng.' },
  { n: 'III', title: 'Bạn duyệt rồi mới gửi', text: 'Bản nháp trả lời do AI soạn theo giọng văn bạn chọn. Thư chỉ được gửi sau khi bạn đọc, sửa nếu cần và bấm xác nhận.' },
]

const FEATURES = [
  { name: 'Hộp thư chung', note: 'nhiều tài khoản Gmail', text: 'Xem thư của mọi tài khoản trong một danh sách, lọc theo từng tài khoản khi cần.' },
  { name: 'Phân loại và ưu tiên', note: 'hạn chót, dự án, họp, giao dịch', text: 'Mỗi thư được xếp vào một nhóm và có mức ưu tiên, để biết nên đọc thư nào trước.' },
  { name: 'Việc cần làm và hạn chót', note: 'gom từ nội dung thư', text: 'Việc và ngày giờ tìm thấy trong thư được tách thành danh sách, sắp theo thời gian.' },
  { name: 'Thư nháp theo giọng văn', note: 'trang trọng, thân thiện, ngắn gọn', text: 'Chọn giọng văn phù hợp với người nhận. Bản nháp luôn chờ bạn xác nhận.' },
  { name: 'Tìm kiếm', note: 'trong tất cả hộp thư', text: 'Tìm thư theo từ khóa hoặc theo nhóm mà không cần mở từng tài khoản.' },
]

function Postmark() {
  return (
    <svg className="mp-postmark" viewBox="0 0 220 120" aria-hidden="true" fill="none" stroke="currentColor">
      <circle cx="60" cy="60" r="52" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="38" strokeWidth="1.2" />
      <defs>
        <path id="mp-pm" d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" />
      </defs>
      <text fontSize="10.5" fontWeight="600" letterSpacing="2.4" fill="currentColor" stroke="none" fontFamily="'Be Vietnam Pro', sans-serif">
        <textPath href="#mp-pm" startOffset="0">MAILPULSE • ĐÃ ĐỌC THƯ •</textPath>
      </text>
      <text x="60" y="58" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor" stroke="none" fontFamily="'Be Vietnam Pro', sans-serif">08:12</text>
      <text x="60" y="73" textAnchor="middle" fontSize="8" fontWeight="600" letterSpacing="1.2" fill="currentColor" stroke="none" fontFamily="'Be Vietnam Pro', sans-serif">THỨ HAI</text>
      <path d="M118 38 q10 -9 20 0 t20 0 t20 0 t20 0" strokeWidth="2.2" />
      <path d="M118 56 q10 -9 20 0 t20 0 t20 0 t20 0" strokeWidth="2.2" />
      <path d="M118 74 q10 -9 20 0 t20 0 t20 0 t20 0" strokeWidth="2.2" />
    </svg>
  )
}

export default function Landing() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [active, setActive] = useState(null)

  const openApp = () => navigate(isAuthenticated ? '/inbox' : '/register')
  const openLogin = () => navigate(isAuthenticated ? '/inbox' : '/login')

  const mark = (key, n, delay, children) => (
    <>
      <span
        className={`mp-mark${active === key ? ' is-active' : ''}`}
        style={{ '--d': `${delay}s` }}
        onMouseEnter={() => setActive(key)}
        onMouseLeave={() => setActive(null)}
      >
        {children}
      </span>
      <sup className="mp-sup">{n}</sup>
    </>
  )

  return (
    <div className="mp-landing">
      <div className="mp-airmail" aria-hidden="true" />

      <header className="mp-mast">
        <div className="mp-wrap mp-mast-in">
          <span className="mp-word">MailPulse <i>AI</i></span>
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

      <main className="mp-wrap">
        <section className="mp-hero">
          <div>
            <h1 className="mp-h1">Đọc thư giúp bạn, ghi hạn chót vào sổ.</h1>
            <p className="mp-lead">
              MailPulse kết nối với các tài khoản Gmail của bạn, tìm hạn chót và việc cần làm trong từng thư, rồi soạn
              sẵn bản nháp trả lời. Thư chỉ được gửi khi bạn đồng ý.
            </p>
            <div className="mp-cta">
              <button type="button" className="mp-btn" onClick={openApp}>Dùng thử bản demo</button>
              <button
                type="button"
                className="mp-text-btn"
                onClick={() => document.getElementById('cach-lam-viec')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Xem cách làm việc
              </button>
            </div>
          </div>

          <figure className="mp-letter-wrap">
            <div className="mp-sheet">
              <Postmark />
              <dl className="mp-sheet-head">
                <dt>Từ</dt><dd>Cô Lan (giảng viên hướng dẫn)</dd>
                <dt>Chủ đề</dt><dd>Nhắc nộp báo cáo DACS2</dd>
              </dl>
              <div className="mp-body">
                <p>Chào em,</p>
                <p>
                  Nhóm em nhớ {mark('task', 1, 0.3, 'nộp báo cáo đồ án DACS2')} {mark('due1', 2, 0.5, 'trước 17:00 thứ Sáu')} nhé.
                  Nhớ kèm file slide và {mark('reply', 3, 0.7, 'gửi lại cô xác nhận đã nhận')}.
                </p>
                <p>Nếu cần gia hạn thì {mark('due2', 4, 0.9, 'báo cô trước thứ Tư')}.</p>
              </div>
            </div>

            <div className="mp-notes">
              <div className="mp-notes-title">Ghi chú của MailPulse</div>
              <ol>
                {NOTES.map((n, i) => (
                  <li key={n.key}>
                    <button
                      type="button"
                      className={`mp-note${active === n.key ? ' is-active' : ''}`}
                      style={{ '--d': `${n.delay}s` }}
                      onMouseEnter={() => setActive(n.key)}
                      onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(n.key)}
                      onBlur={() => setActive(null)}
                    >
                      <b>{i + 1}</b>
                      <span><em>{n.kind}.</em> {n.text}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <figcaption className="mp-caption">Ví dụ minh họa: một thư mẫu và các ghi chú MailPulse tạo ra.</figcaption>
          </figure>
        </section>

        <section id="cach-lam-viec" className="mp-part">
          <div>
            <h2 className="mp-h2">Cách làm việc</h2>
            <p className="mp-part-sub">Ba bước, bạn giữ quyền quyết định.</p>
          </div>
          <ol className="mp-steps">
            {STEPS.map((s) => (
              <li key={s.n} className="mp-step">
                <div className="mp-step-n">{s.n}</div>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="chuc-nang" className="mp-part">
          <div>
            <h2 className="mp-h2">Chức năng</h2>
          </div>
          <ul className="mp-toc">
            {FEATURES.map((f) => (
              <li key={f.name}>
                <div className="mp-toc-row">
                  <span className="mp-toc-name">{f.name}</span>
                  <span className="mp-toc-dots" aria-hidden="true" />
                  <span className="mp-toc-note">{f.note}</span>
                </div>
                <p>{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="du-lieu" className="mp-part">
          <div>
            <h2 className="mp-h2">Dữ liệu của bạn</h2>
          </div>
          <div className="mp-prose">
            <p>
              <strong>AI chạy trên máy của bạn.</strong> Phân tích và soạn thư dùng mô hình chạy cục bộ (Ollama), nên
              nội dung email không được gửi cho nhà cung cấp AI bên thứ ba.
            </p>
            <p>
              <strong>Không có thư nào tự gửi đi.</strong> Mọi bản nháp đều chờ bạn xác nhận.
            </p>
            <div className="mp-notice">
              <h3>Đây là bản demo của đồ án</h3>
              <p>
                Google OAuth đang ở chế độ thử nghiệm và chỉ dùng tài khoản thử. Ứng dụng chưa mở cho người dùng công
                khai.
              </p>
            </div>
          </div>
        </section>

        <section className="mp-last">
          <p>Thử với một hộp thư Gmail thử nghiệm.</p>
          <div className="mp-cta" style={{ marginTop: 0 }}>
            <button type="button" className="mp-btn" onClick={openApp}>Dùng thử bản demo</button>
            <button type="button" className="mp-text-btn" onClick={openLogin}>Tôi đã có tài khoản</button>
          </div>
        </section>
      </main>

      <footer className="mp-foot">
        <div className="mp-wrap mp-foot-in">
          <span className="mp-word">MailPulse <i>AI</i></span>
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
