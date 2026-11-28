import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/patrick-hand/400.css'
import { useAuth } from '../hooks/useAuth'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import './Landing.css'

// Những cụm chữ AI rút ra từ email mẫu, mỗi cụm gắn với một kết quả ở khay bên phải.
const EXTRACTED = [
  { key: 'due1', kind: 'late', label: 'Hạn chót', value: 'Thứ Sáu, 17:00', delay: 1.0 },
  { key: 'task', kind: 'task', label: 'Việc cần làm', value: 'Nộp báo cáo DACS2 kèm slide', delay: 1.3 },
  { key: 'due2', kind: 'late', label: 'Hạn chót', value: 'Thứ Tư: xin gia hạn nếu cần', delay: 1.6 },
  { key: 'reply', kind: 'ok', label: 'Cần trả lời', value: 'Xác nhận đã nhận thông báo', delay: 1.9 },
]

const VOICES = [
  {
    id: 'formal',
    name: 'Trang trọng',
    hint: 'Gửi thầy cô, đối tác, cấp trên',
    lines: [
      'Kính gửi cô Lan,',
      'Nhóm em xin xác nhận đã nhận thông báo và sẽ nộp báo cáo đồ án DACS2 kèm slide trước 17:00 thứ Sáu.',
      'Em xin cảm ơn cô. Trân trọng.',
    ],
  },
  {
    id: 'friendly',
    name: 'Thân thiện',
    hint: 'Đồng nghiệp, nhóm làm việc',
    lines: [
      'Dạ em chào cô ạ!',
      'Nhóm em nhận được rồi ạ. Trước 5 giờ chiều thứ Sáu tụi em sẽ nộp đủ báo cáo và slide.',
      'Cảm ơn cô đã nhắc nha.',
    ],
  },
  {
    id: 'short',
    name: 'Ngắn gọn',
    hint: 'Trả lời nhanh giữa giờ làm',
    lines: ['Dạ nhóm em đã nhận. Em nộp báo cáo và slide trước 17:00 thứ Sáu ạ.'],
  },
]

const CATEGORIES = [
  { name: 'Hạn chót', n: 4, color: 'var(--mp-stamp)', w: '56%' },
  { name: 'Dự án và báo cáo', n: 7, color: 'var(--mp-blue)', w: '100%' },
  { name: 'Thư mời họp', n: 2, color: 'var(--mp-mark-strong)', w: '30%' },
  { name: 'Giao dịch và hóa đơn', n: 3, color: '#29a36a', w: '42%' },
]

export default function Landing() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [active, setActive] = useState(null)
  const [voice, setVoice] = useState('formal')

  const openApp = () => navigate(isAuthenticated ? '/inbox' : '/register')
  const openLogin = () => navigate(isAuthenticated ? '/inbox' : '/login')
  const currentVoice = VOICES.find((v) => v.id === voice)

  const mark = (key, delay, children) => (
    <mark
      className={`mp-mark${active === key ? ' is-active' : ''}`}
      style={{ '--d': `${delay}s` }}
      onMouseEnter={() => setActive(key)}
      onMouseLeave={() => setActive(null)}
    >
      {children}
    </mark>
  )

  return (
    <div className="mp-landing">
      <header className="mp-nav">
        <div className="mp-wrap mp-nav-in">
          <Logo size="md" />
          <nav className="mp-nav-links" aria-label="Điều hướng chính">
            <a href="#cach-hoat-dong">Cách hoạt động</a>
            <a href="#giong-van">Giọng văn</a>
            <a href="#rieng-tu">Riêng tư</a>
          </nav>
          <div className="mp-nav-end">
            <ThemeToggle variant="switch" />
            <button type="button" className="mp-link-btn" onClick={openLogin}>
              {isAuthenticated ? 'Vào hộp thư' : 'Đăng nhập'}
            </button>
            <button type="button" className="mp-btn mp-btn--sm" onClick={openApp}>
              {isAuthenticated ? 'Mở ứng dụng' : 'Dùng thử bản demo'}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="mp-hero">
          <div className="mp-wrap mp-hero-grid">
            <div>
              <h1 className="mp-h1">Email đến lộn xộn. Việc cần làm thì rõ ràng.</h1>
              <p className="mp-lead">
                MailPulse đọc các hộp thư Gmail của bạn, tìm ra hạn chót và việc cần làm, rồi soạn sẵn bản nháp
                trả lời để bạn xem lại trước khi gửi.
              </p>
              <div className="mp-cta">
                <button type="button" className="mp-btn" onClick={openApp}>Dùng thử bản demo</button>
                <button type="button" className="mp-btn mp-btn--ghost" onClick={() => document.getElementById('cach-hoat-dong')?.scrollIntoView({ behavior: 'smooth' })}>
                  Xem cách hoạt động
                </button>
              </div>
              <p className="mp-hand-note">Rê chuột vào một mục bên phải để thấy nó nằm ở đâu trong email.</p>
            </div>

            <div className="mp-desk" aria-label="Ví dụ MailPulse đọc một email">
              <article className="mp-mail">
                <span className="mp-stamp">CẦN TRẢ LỜI</span>
                <div className="mp-mail-head">
                  <div className="mp-avatar" aria-hidden="true">L</div>
                  <div>
                    <div className="mp-mail-from">Cô Lan (GVHD)</div>
                    <div className="mp-mail-subj">Nhắc nộp báo cáo DACS2</div>
                  </div>
                  <div className="mp-mail-time">08:12</div>
                </div>
                <div className="mp-mail-body">
                  <p>Chào em,</p>
                  <p>
                    Nhóm em nhớ {mark('task', 0.3, 'nộp báo cáo đồ án DACS2')} {mark('due1', 0.7, 'trước 17:00 thứ Sáu')} nhé.
                    Nhớ kèm file slide và {mark('reply', 1.1, 'gửi lại cô xác nhận đã nhận')}.
                  </p>
                  <p>
                    Nếu cần gia hạn thì {mark('due2', 1.5, 'báo cô trước thứ Tư')}.
                  </p>
                </div>
              </article>

              <aside className="mp-tray">
                <h2 className="mp-tray-title">MailPulse rút ra</h2>
                <ul className="mp-chips">
                  {EXTRACTED.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        className={`mp-chip${active === item.key ? ' is-active' : ''}`}
                        style={{ '--d': `${item.delay}s` }}
                        onMouseEnter={() => setActive(item.key)}
                        onMouseLeave={() => setActive(null)}
                        onFocus={() => setActive(item.key)}
                        onBlur={() => setActive(null)}
                      >
                        <span className={`mp-chip-dot${item.kind === 'late' ? ' mp-chip-dot--late' : item.kind === 'ok' ? ' mp-chip-dot--ok' : ''}`} />
                        <span className="mp-chip-k">{item.label}</span>
                        <span className="mp-chip-v">{item.value}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mp-draft">
                  <span className="mp-draft-tag">Bản nháp do AI soạn, chưa gửi</span>
                  <q>Dạ em chào cô, nhóm em xin xác nhận sẽ nộp báo cáo và slide trước 17:00 thứ Sáu ạ.</q>
                </div>
              </aside>
            </div>
          </div>
        </section>

        <section id="cach-hoat-dong" className="mp-section mp-section--band">
          <div className="mp-wrap">
            <h2 className="mp-h2">Từ hộp thư đến danh sách việc, ba bước</h2>
            <p className="mp-sub">Bạn không phải đọc lại từng thư. MailPulse làm phần đọc, bạn giữ quyền quyết định.</p>

            <ol className="mp-steps">
              <li className="mp-step">
                <div className="mp-step-n">1</div>
                <div>
                  <h3>Kết nối nhiều Gmail vào một hộp thư</h3>
                  <p>Đăng nhập bằng Google, thêm tài khoản công việc, tài khoản nhóm, tài khoản cá nhân. Thư của tất cả hiện chung một danh sách.</p>
                </div>
                <div className="mp-frag">
                  <div className="mp-accts">
                    <span className="mp-acct mp-acct--on">Tất cả <b>17</b></span>
                    <span className="mp-acct"><i style={{ background: 'var(--mp-blue)' }} />ten.cua.ban@gmail.com <b>12</b></span>
                    <span className="mp-acct"><i style={{ background: '#29a36a' }} />nhom.dacs2@gmail.com <b>5</b></span>
                  </div>
                </div>
              </li>

              <li className="mp-step">
                <div className="mp-step-n">2</div>
                <div>
                  <h3>AI phân loại, tóm tắt, tìm hạn chót</h3>
                  <p>Mỗi thư được xếp vào nhóm, gắn mức ưu tiên, và các việc cần làm cùng hạn chót được tách ra thành danh sách riêng.</p>
                </div>
                <div className="mp-frag mp-bars" role="list" aria-label="Ví dụ phân loại thư">
                  {CATEGORIES.map((c) => (
                    <div className="mp-bar" role="listitem" key={c.name}>
                      <span>{c.name}</span>
                      <span className="mp-bar-track"><span className="mp-bar-fill" style={{ display: 'block', width: c.w, background: c.color }} /></span>
                      <span className="mp-bar-n">{c.n}</span>
                    </div>
                  ))}
                </div>
              </li>

              <li className="mp-step">
                <div className="mp-step-n">3</div>
                <div>
                  <h3>Bạn xem bản nháp rồi mới gửi</h3>
                  <p>AI chỉ soạn nháp. Thư chỉ được gửi sau khi bạn đọc, sửa nếu cần, và bấm xác nhận.</p>
                </div>
                <div className="mp-frag mp-send">
                  <small>Chưa gửi. Bạn bấm Gửi để xác nhận.</small>
                  <span style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="mp-btn mp-btn--sm mp-btn--ghost" tabIndex={-1}>Sửa nháp</button>
                    <button type="button" className="mp-btn mp-btn--sm" tabIndex={-1}>Gửi</button>
                  </span>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section id="giong-van" className="mp-section">
          <div className="mp-wrap">
            <h2 className="mp-h2">Cùng một email, ba giọng văn</h2>
            <p className="mp-sub">Chọn giọng văn phù hợp với người nhận. MailPulse soạn bản nháp theo giọng đó.</p>

            <div className="mp-voice">
              <div className="mp-tabs" role="tablist" aria-label="Giọng văn trả lời">
                {VOICES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="tab"
                    id={`tab-${v.id}`}
                    aria-selected={voice === v.id}
                    aria-controls="voice-panel"
                    className="mp-tab"
                    onClick={() => setVoice(v.id)}
                  >
                    <strong>{v.name}</strong>
                    <span>{v.hint}</span>
                  </button>
                ))}
              </div>
              <div className="mp-note" id="voice-panel" role="tabpanel" aria-labelledby={`tab-${voice}`}>
                <div className="mp-note-meta">Trả lời: Nhắc nộp báo cáo DACS2</div>
                <div className="mp-note-text">
                  {currentVoice.lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="rieng-tu" className="mp-section mp-section--band">
          <div className="mp-wrap mp-priv">
            <div>
              <h2 className="mp-h2">AI chạy trên máy của bạn</h2>
              <ul className="mp-facts">
                <li>
                  <strong>Nội dung email không gửi cho nhà cung cấp AI bên thứ ba.</strong>
                  <span>Phân tích và soạn thư dùng mô hình chạy cục bộ (Ollama).</span>
                </li>
                <li>
                  <strong>Không có thư nào tự gửi đi.</strong>
                  <span>Mọi bản nháp đều chờ bạn xác nhận.</span>
                </li>
              </ul>
            </div>
            <div className="mp-demo-note">
              <h3>Đây là bản demo của đồ án</h3>
              <p>
                Ứng dụng đang ở chế độ thử nghiệm của Google OAuth và chạy với tài khoản thử. Chưa mở cho người dùng
                công khai.
              </p>
            </div>
          </div>
        </section>

        <section className="mp-section mp-final">
          <div className="mp-wrap">
            <h2 className="mp-h2">Thử với hộp thư của chính bạn</h2>
            <p className="mp-sub">Tạo tài khoản, kết nối Gmail thử nghiệm và xem MailPulse đọc thư thật.</p>
            <div className="mp-cta">
              <button type="button" className="mp-btn" onClick={openApp}>Dùng thử bản demo</button>
              <button type="button" className="mp-btn mp-btn--ghost" onClick={openLogin}>Tôi đã có tài khoản</button>
            </div>
          </div>
        </section>
      </main>

      <footer className="mp-foot">
        <div className="mp-wrap mp-foot-in">
          <Logo size="sm" />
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
