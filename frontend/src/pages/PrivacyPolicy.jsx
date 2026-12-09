import React from 'react'
import { Link } from 'react-router-dom'
import { Database, EyeOff, KeyRound, LockKeyhole, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function PrivacyPolicy() {
  const disclosure = usePublicDisclosure()

  const sections = [
    {
      icon: UserCheck,
      title: '1. Đơn vị vận hành & Phạm vi áp dụng',
      items: [
        `Đơn vị vận hành hệ thống: ${disclosure.operator}.`,
        'Áp dụng cho người dùng truy cập MailPulse AI (bao gồm môi trường Private Beta giới hạn mã mời theo từng địa chỉ email).',
        'Mọi kết nối Google OAuth chỉ dùng để đồng bộ và đọc/gửi email cơ bản; xử lý AI mặc định TẮT và chỉ kích hoạt khi bạn chủ động bật Opt-in riêng.',
      ],
    },
    {
      icon: Database,
      title: '2. Nhóm dữ liệu thu thập tối thiểu',
      items: [
        'Thông tin tài khoản: địa chỉ email đăng ký, họ tên hiển thị, mật khẩu băm một chiều bằng bcrypt.',
        'Thông tin liên kết Gmail: Google subject ID, địa chỉ Gmail, phạm vi quyền (scopes) và OAuth access/refresh token được mã hóa đối xứng bằng Fernet trước khi lưu trữ.',
        'Dữ liệu email phục vụ hộp thư hợp nhất: tiêu đề, người gửi/người nhận, snippet, nội dung thuần/HTML, nhãn thư và metadata tệp đính kèm (tên file, loại MIME, dung lượng).',
        'Ranh giới dữ liệu bên thứ ba trong email: người gửi, người nhận (To/Cc/Bcc) và cá nhân được nhắc tên trong nội dung thư chỉ được lưu/hiển thị để phục vụ chính hộp thư của bạn; hệ thống không lập hồ sơ riêng cho bên thứ ba đó, không bán hay chia sẻ dữ liệu ngoài danh sách Subprocessors.',
        'Dữ liệu giọng nói (Voice-to-Mail): khi bạn chủ động bấm nút micro để đọc nội dung thư, âm thanh được nhận diện qua Web Speech API của trình duyệt thành văn bản bản nháp để bạn tự kiểm tra; backend không lưu trữ file âm thanh ghi âm.',
        'Dữ liệu phân tích AI & nháp thư (chỉ sinh dữ liệu AI khi bạn bật Opt-in): tóm tắt, mức độ ưu tiên, action items, deadlines, persona và bản nháp email.',
        'Nhật ký bảo mật & đồng ý: audit_logs (IP đã lọc qua TRUSTED_PROXY_IPS, User-Agent, hành động) và ai_processing_consent_events (OPT_IN / OPT_OUT, policy_version, timestamp).',
      ],
    },
    {
      icon: KeyRound,
      title: '3. Quyền truy cập Google OAuth & Human-in-the-Loop',
      items: [
        'Đăng nhập Google chỉ yêu cầu quyền nhận dạng cơ bản: openid, email, profile.',
        'Kết nối hộp thư Gmail chỉ xin hai phạm vi tối thiểu: gmail.readonly (đọc/đồng bộ thư) và gmail.compose (tạo nháp và gửi thư khi bạn bấm gửi). Hệ thống không xin quyền xóa toàn hộp thư (mail.google.com).',
        'Nguyên tắc Human-in-the-Loop: AI không bao giờ tự động gửi email. Mọi thư gửi đi đều phải qua bước bạn tự kiểm tra nội dung và bấm xác nhận.',
        'Luồng OAuth sử dụng PKCE (S256), browser nonce, OIDC nonce và state hết hạn sau 10 phút; authorization code được mã hóa tạm thời ở backend.',
      ],
    },
    {
      icon: EyeOff,
      title: '4. Cam kết không huấn luyện AI & Không chia sẻ thương mại',
      items: [
        'MailPulse AI không bán, không cho thuê và không chia sẻ dữ liệu email của bạn cho bên quảng cáo hoặc bên thứ ba ngoài danh sách Subprocessors công khai.',
        'Nội dung email không được sử dụng để huấn luyện các mô hình AI công khai.',
        `Chế độ AI hiện tại của hệ thống: ${disclosure.ai_provider}${disclosure.ai_endpoint ? ` (${disclosure.ai_endpoint})` : ' (chạy heuristic nội bộ, không gửi dữ liệu ra ngoài)'}.`,
      ],
    },
    {
      icon: LockKeyhole,
      title: '5. Quyền của người dùng',
      items: [
        'Quyền bật/tắt AI độc lập (Opt-in / Opt-out) bất kỳ lúc nào trong Cài đặt tài khoản mà không ảnh hưởng đến đồng bộ, đọc và gửi email thủ công.',
        'Quyền ngắt kết nối Gmail ngay lập tức: hệ thống thu hồi token với Google và xóa token lưu trữ.',
        'Quyền xóa toàn bộ dữ liệu cá nhân và tài khoản khỏi PostgreSQL thông qua nút xóa dữ liệu trong Cài đặt tài khoản.',
      ],
    },
    {
      icon: ShieldAlert,
      title: '6. Khuyến cáo đối với bản thử nghiệm Beta',
      items: [
        'Môi trường Beta sử dụng hạ tầng ngắn hạn, không có cam kết sao lưu định kỳ tự động (PITR). Khuyến cáo chỉ kết nối hộp thư Gmail phụ/thử nghiệm.',
        'Xem thêm chi tiết tại các trang Chính sách AI, Bên xử lý dữ liệu và Lưu trữ & Xóa dữ liệu ở mục lục bên cạnh.',
      ],
    },
  ]

  return (
    <LegalLayout
      title="Chính sách Quyền riêng tư"
      subtitle="Minh bạch dữ liệu thu thập tối thiểu, quyền truy cập Google OAuth, cam kết Human-in-the-Loop và quyền kiểm soát dữ liệu của bạn trên MailPulse AI."
      badgeLabel="Quyền riêng tư & Dữ liệu"
      icon={ShieldCheck}
    >
      <div className="privacy-grid">
        {sections.map((section) => {
          const CardIcon = section.icon
          return (
            <article key={section.title} className="privacy-card glass-panel">
              <div className="privacy-card-head">
                <span className="privacy-card-icon">
                  <CardIcon size={18} />
                </span>
                <h2>{section.title}</h2>
              </div>
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          )
        })}
      </div>
      <div className="legal-callout glass-panel">
        <strong>Liên kết nhanh:</strong>{' '}
        <Link to="/ai-policy">Chính sách xử lý AI</Link> ·{' '}
        <Link to="/subprocessors">Danh sách bên xử lý dữ liệu</Link> ·{' '}
        <Link to="/data-retention">Lưu trữ &amp; Xóa dữ liệu</Link> ·{' '}
        <Link to="/cookie-policy">Cookie &amp; Lưu trữ cục bộ</Link>
      </div>
    </LegalLayout>
  )
}
