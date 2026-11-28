import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import { useAuth } from '../hooks/useAuth'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import './Landing.css'

// Các kết quả AI rút ra từ email mẫu; mỗi mục gắn với một cụm chữ được bôi vàng trong email.
const FOUND = [
  { key: 'due1', label: 'Hạn chót', value: 'Thứ Sáu, 17:00', tone: 'var(--mp-red)', delay: 0.9 },
  { key: 'task', label: 'Việc cần làm', value: 'Nộp báo cáo DACS2 kèm slide', tone: 'var(--mp-blue)', delay: 1.2 },
  { key: 'due2', label: 'Hạn chót', value: 'Thứ Tư, xin gia hạn nếu cần', tone: 'var(--mp-red)', delay: 1.5 },
  { key: 'reply', label: 'Cần trả lời', value: 'Xác nhận đã nhận thông báo', tone: 'var(--mp-green)', delay: 1.8 },
]

const INBOX = [
  { from: 'Cô Lan (GVHD)', time: '08:12', subject: 'Nhắc nộp báo cáo DACS2', tag: 'Hạn chót', color: 'var(--mp-red)', on: true },
  { from: 'Phòng Đào tạo', time: '07:40', subject: 'Lịch thi học kỳ I', tag: 'Thư mời', color: 'var(--mp-amber)' },
  { from: 'Nhóm DACS2', time: 'Hôm qua', subject: 'Cập nhật tiến độ tuần 8', tag: 'Dự án', color: 'var(--mp-blue)' },
  { from: 'Ngân hàng', time: 'Hôm qua', subject: 'Biên lai giao dịch', tag: 'Giao dịch', color: 'var(--mp-green)' },
]

const VOICES = [
  {
    id: 'formal',
    name: 'Trang trọng',
    lines: [
      'Kính gửi cô Lan,',
      'Nhóm em xin xác nhận đã nhận thông báo và sẽ nộp báo cáo đồ án DACS2 kèm slide trước 17:00 thứ Sáu.',
      'Em xin cảm ơn cô. Trân trọng.',
    ],
  },
  {
    id: 'friendly',
    name: 'Thân thiện',
    lines: [
      'Dạ em chào cô ạ!',
      'Nhóm em nhận được rồi ạ. Trước 5 giờ chiều thứ Sáu tụi em sẽ nộp đủ báo cáo và slide.',
      'Cảm ơn cô đã nhắc nha.',
    ],
  },
  {
    id: 'short',
    name: 'Ngắn gọn',
    lines: ['Dạ nhóm em đã nhận. Em nộp báo cáo và slide trước 17:00 thứ Sáu ạ.'],
  },
]

const CATEGORIES = [
  { name: 'Hạn chót', n: 4, color: 'var(--mp-red)', w: '57%' },
  { name: 'Dự án và báo cáo', n: 7, color: 'var(--mp-blue)', w: '100%' },
  { name: 'Thư mời họp', n: 2, color: 'var(--mp-amber)', w: '29%' },
  { name: 'Giao dịch và hóa đơn', n: 3, color: 'var(--mp-green)', w: '43%' },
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
        <div className="mp-nav-in">
          <Logo size="md" />
          <nav className="mp-nav-links" aria-label="Điều hướng chính">
            <a href="#cach-hoat-dong">Cách hoạt động</a>
            <a href="#tinh-nang">Tính năng</a>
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

      <main className="mp-frame">
        <section>
          <div className="mp-hero-top mp-center">
            <h1 className="mp-h1"><span className="mp-line">Email đến lộn xộn.</span> <span className="mp-line">Việc cần làm thì rõ ràng.</span></h1>
            <p className="mp-lead">
              MailPulse đọc các hộp thư Gmail của bạn, tìm ra hạn chót và việc cần làm, rồi soạn sẵn bản nháp trả lời
              để bạn xem lại trước khi gửi.
            </p>
            <div className="mp-cta">
              <button type="button" className="mp-btn" onClick={openApp}>Dùng thử bản demo</button>
              <button
                type="button"
                className="mp-btn mp-btn--ghost"
                onClick={() => document.getElementById('cach-hoat-dong')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Xem cách hoạt động
              </button>
            </div>
            <p className="mp-fine">
              Đã có tài khoản? <button type="button" onClick={openLogin}>Vào hộp thư</button>
            </p>
          </div>

          <div className="mp-stage">
            <div className="mp-app" aria-label="Ví dụ giao diện MailPulse đọc một email">
              <aside className="mp-side" aria-hidden="true">
                <div className="mp-side-brand">MailPulse</div>
                <div className="mp-side-item mp-side-item--on">Hộp thư <b>17</b></div>
                <div className="mp-side-item">Bản nháp <b>2</b></div>
                <div className="mp-side-item">Việc cần làm <b>7</b></div>
                <div className="mp-side-item">Hạn chót <b>4</b></div>
                <div className="mp-side-item">Giọng văn</div>
                <div className="mp-side-item">Tài khoản</div>
              </aside>

              <div className="mp-list" aria-hidden="true">
                <div className="mp-list-head">Tất cả hộp thư <span>17 thư</span></div>
                {INBOX.map((m) => (
                  <div key={m.subject} className={`mp-row${m.on ? ' mp-row--on' : ''}`}>
                    <div className="mp-row-top">{m.from}<span>{m.time}</span></div>
                    <div className="mp-row-sub">{m.subject}</div>
                    <span className="mp-tag" style={{ '--tag': m.color }}>{m.tag}</span>
                  </div>
                ))}
              </div>

              <article className="mp-read">
                <div className="mp-read-head">
                  <div className="mp-avatar" aria-hidden="true">L</div>
                  <div>
                    <div className="mp-read-from">Cô Lan (GVHD)</div>
                    <div className="mp-read-subj">Nhắc nộp báo cáo DACS2</div>
                  </div>
                  <div className="mp-read-time">08:12</div>
                </div>
                <div className="mp-read-body">
                  <p>Chào em,</p>
                  <p>
                    Nhóm em nhớ {mark('task', 0.3, 'nộp báo cáo đồ án DACS2')} {mark('due1', 0.6, 'trước 17:00 thứ Sáu')} nhé.
                    Nhớ kèm file slide và {mark('reply', 0.9, 'gửi lại cô xác nhận đã nhận')}.
                  </p>
                  <p>Nếu cần gia hạn thì {mark('due2', 1.2, 'báo cô trước thứ Tư')}.</p>
                </div>

                <div className="mp-found">
                  <div className="mp-found-title">MailPulse rút ra</div>
                  <div className="mp-chips">
                    {FOUND.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        className={`mp-chip${active === item.key ? ' is-active' : ''}`}
                        style={{ '--d': `${item.delay}s`, '--tone': item.tone }}
                        onMouseEnter={() => setActive(item.key)}
                        onMouseLeave={() => setActive(null)}
                        onFocus={() => setActive(item.key)}
                        onBlur={() => setActive(null)}
                      >
                        <span className="mp-chip-k">{item.label}</span>
                        <span className="mp-chip-v">{item.value}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mp-found-draft">
                    Bản nháp do AI soạn, chưa gửi
                    <q>Dạ em chào cô, nhóm em xin xác nhận sẽ nộp báo cáo và slide trước 17:00 thứ Sáu ạ.</q>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="cach-hoat-dong" className="mp-band">
          <div className="mp-pad mp-center">
            <h2 className="mp-h2">Từ hộp thư đến danh sách việc, ba bước</h2>
            <p className="mp-sub">Bạn không phải đọc lại từng thư. MailPulse làm phần đọc, bạn giữ quyền quyết định.</p>
          </div>
          <ol className="mp-steps">
            <li className="mp-step">
              <div className="mp-step-n">1</div>
              <h3>Kết nối Gmail</h3>
              <p>Đăng nhập bằng Google và thêm các tài khoản công việc, tài khoản nhóm, tài khoản cá nhân.</p>
            </li>
            <li className="mp-step">
              <div className="mp-step-n">2</div>
              <h3>AI đọc và rút ý</h3>
              <p>Mỗi thư được phân loại, tóm tắt, gắn mức ưu tiên. Hạn chót và việc cần làm được tách ra.</p>
            </li>
            <li className="mp-step">
              <div className="mp-step-n">3</div>
              <h3>Bạn duyệt rồi mới gửi</h3>
              <p>AI chỉ soạn nháp. Thư chỉ được gửi sau khi bạn đọc, sửa nếu cần, và bấm xác nhận.</p>
            </li>
          </ol>
        </section>

        <section id="tinh-nang" className="mp-band">
          <div className="mp-pad mp-center">
            <h2 className="mp-h2">Mọi thứ cần để xử lý hộp thư</h2>
          </div>
          <div className="mp-grid">
            <div className="mp-cell">
              <span className="mp-chip-label">Hộp thư</span>
              <h3>Nhiều Gmail, một danh sách</h3>
              <p>Thư của tất cả tài khoản hiện chung một nơi. Lọc theo tài khoản khi cần.</p>
              <div className="mp-tile">
                <div className="mp-card">
                  <div className="mp-accts">
                    <span className="mp-acct mp-acct--on">Tất cả <b>17</b></span>
                    <span className="mp-acct"><i style={{ background: 'var(--mp-blue)' }} />ten.cua.ban@gmail.com <b>12</b></span>
                    <span className="mp-acct"><i style={{ background: 'var(--mp-green)' }} />nhom.dacs2@gmail.com <b>5</b></span>
                  </div>
                  <div className="mp-mini">
                    <div>Cô Lan (GVHD)<span>ten.cua.ban</span></div>
                    <div>Nhóm DACS2<span>nhom.dacs2</span></div>
                    <div>Phòng Đào tạo<span>ten.cua.ban</span></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mp-cell">
              <span className="mp-chip-label">Phân loại</span>
              <h3>Thư được xếp theo việc phải làm</h3>
              <p>Hạn chót, dự án, thư mời họp, giao dịch. Biết ngay nhóm nào cần xem trước.</p>
              <div className="mp-tile">
                <div className="mp-card mp-bars" role="list" aria-label="Ví dụ phân loại thư">
                  {CATEGORIES.map((c) => (
                    <div className="mp-bar" role="listitem" key={c.name}>
                      <span>{c.name}</span>
                      <span className="mp-bar-track"><span className="mp-bar-fill" style={{ width: c.w, background: c.color }} /></span>
                      <span className="mp-bar-n">{c.n}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mp-cell">
              <span className="mp-chip-label">Hạn chót</span>
              <h3>Việc cần làm có ngày giờ rõ ràng</h3>
              <p>Hạn chót tìm thấy trong thư được gom thành một danh sách, sắp theo thời gian.</p>
              <div className="mp-tile">
                <ul className="mp-card mp-due">
                  <li style={{ '--c': 'var(--mp-red)' }}><time>T6 17:00</time>Nộp báo cáo DACS2<span>Cô Lan</span></li>
                  <li><time>T4 09:00</time>Họp nhóm tuần 9<span>Nhóm DACS2</span></li>
                  <li><time>T2 12:00</time>Gửi lại bản chỉnh sửa<span>Phòng Đào tạo</span></li>
                </ul>
              </div>
            </div>

            <div className="mp-cell">
              <span className="mp-chip-label">Bản nháp</span>
              <h3>Cùng một email, ba giọng văn</h3>
              <p>Chọn giọng văn phù hợp với người nhận. MailPulse soạn bản nháp theo giọng đó.</p>
              <div className="mp-tile">
                <div className="mp-card">
                  <div className="mp-voice-tabs" role="tablist" aria-label="Giọng văn trả lời">
                    {VOICES.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        role="tab"
                        id={`tab-${v.id}`}
                        aria-selected={voice === v.id}
                        aria-controls="voice-panel"
                        className="mp-voice-tab"
                        onClick={() => setVoice(v.id)}
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>
                  <div className="mp-voice-text" id="voice-panel" role="tabpanel" aria-labelledby={`tab-${voice}`}>
                    {currentVoice.lines.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="rieng-tu" className="mp-band">
          <div className="mp-pad mp-priv">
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
              <span className="mp-tag">Bản demo</span>
              <h3>Đây là bản demo của đồ án</h3>
              <p>
                Ứng dụng đang ở chế độ thử nghiệm của Google OAuth và chạy với tài khoản thử. Chưa mở cho người dùng
                công khai.
              </p>
            </div>
          </div>
        </section>

        <section className="mp-band">
          <div className="mp-pad mp-center">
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
        <div className="mp-foot-in">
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
