import React from 'react'
import { Link } from 'react-router-dom'
import { Database, EyeOff, KeyRound, LockKeyhole, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function PrivacyPolicy() {
  const disclosure = usePublicDisclosure()
  const aiProcessingStatement =
    disclosure.ai_status === 'disabled'
      ? 'AI đang bị tắt trên môi trường Cloud; nội dung email không được gửi tới bộ xử lý AI.'
      : disclosure.ai_status === 'configured_not_health_checked'
      ? `AI Provider ${disclosure.ai_provider} đã được cấu hình nhưng chưa được kiểm tra hoạt động thực tế; không bật AI cho tới khi cấu hình và bên xử lý được xác minh.`
      : disclosure.ai_status === 'development_mock'
      ? 'Môi trường Development dùng Mock heuristic để kiểm thử, không phải AI thật và không được phép cấu hình trên Cloud.'
      : 'Không thể xác minh trạng thái xử lý AI từ backend; không bật AI cho tới khi trạng thái được xác nhận.'

  const sections = [
    {
      icon: UserCheck,
      title: '1. Đơn vị vận hành & Phạm vi áp dụng',
      items: [
        `Đơn vị vận hành hệ thống: ${disclosure.operator}.`,
        'Áp dụng cho người dùng truy cập MailPulse AI (bao gồm môi trường Private Beta giới hạn mã mời theo từng địa chỉ email).',
        'Bản online hiện đăng nhập và tạo tài khoản bằng Google, chỉ yêu cầu thông tin danh tính cơ bản. Kết nối Gmail là chức năng riêng và bị tắt trên Cloud.',
        'Đăng ký bằng mật khẩu, gửi mã xác minh và khôi phục mật khẩu hiện tạm đóng. Nếu được bật sau này, email giao dịch sẽ được gửi qua nhà cung cấp công bố trong danh sách Bên xử lý dữ liệu.',
      ],
    },
    {
      icon: Database,
      title: '2. Nhóm dữ liệu thu thập tối thiểu',
      items: [
        'Thông tin tài khoản Google: mã định danh Google (subject ID), email đã xác minh và tên hiển thị. MailPulse AI không nhận mật khẩu Google. Tài khoản mật khẩu, nếu được bật riêng, lưu mật khẩu băm bằng bcrypt.',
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
        aiProcessingStatement,
      ],
    },
    {
      icon: LockKeyhole,
      title: '5. Quyền của người dùng',
      items: [
        'Quyền bật/tắt AI độc lập (Opt-in / Opt-out) bất kỳ lúc nào trong Cài đặt tài khoản mà không ảnh hưởng đến đồng bộ, đọc và gửi email thủ công.',
        'Khi ngắt kết nối Gmail, hệ thống xóa token lưu trong ứng dụng và thử thu hồi quyền tại Google. Nếu Google không xác nhận thu hồi thành công, bạn cần tự thu hồi trong Google Account.',
        'Quyền xóa toàn bộ dữ liệu cá nhân và tài khoản khỏi PostgreSQL thông qua nút xóa dữ liệu trong Cài đặt tài khoản.',
      ],
    },
    {
      icon: ShieldAlert,
      title: '6. Giới hạn dịch vụ và vận hành',
      items: [
        'Hạ tầng miễn phí có thể ngủ, chậm hoặc gián đoạn. Chưa có cam kết thời gian hoạt động hoặc backup/restore đã được xác nhận trên môi trường Cloud. Không dùng ứng dụng làm bản lưu duy nhất của dữ liệu quan trọng.',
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
      policyId="privacy"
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
