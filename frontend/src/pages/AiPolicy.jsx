import React from 'react'
import { Bot, Cpu, LockKeyhole, ShieldCheck, Sliders } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function AiPolicy() {
  const disclosure = usePublicDisclosure()
  const provider = disclosure.ai_provider || 'unavailable'
  const aiDisabled = disclosure.ai_opt_in_available !== true
  const providerStatement =
    disclosure.ai_status === 'disabled'
      ? 'AI đang bị tắt trên môi trường Cloud. Không gửi nội dung email tới Ollama hay dịch vụ AI khác; các chức năng email thủ công vẫn hoạt động.'
      : disclosure.ai_status === 'configured_not_health_checked'
      ? `Nhà cung cấp ${provider} đã được cấu hình nhưng chưa được kiểm chứng bằng dịch vụ thật. Đây là bộ xử lý hosted, không phải AI chạy trên máy người dùng; cần xác minh quyền truy cập, vùng xử lý và subprocessor trước khi bật Opt-in.`
      : disclosure.ai_status === 'development_mock'
      ? 'Môi trường Development dùng Mock heuristic để kiểm thử; đây không phải AI thật, không truyền dữ liệu tới LLM và không được phép bật trong Cloud.'
      : 'Không xác minh được cấu hình AI hiện tại; AI Opt-in bị khóa cho tới khi backend công bố trạng thái runtime.'

  const sections = [
    {
      icon: Sliders,
      title: '1. Nguyên tắc AI Opt-in độc lập & Mặc định TẮT',
      items: [
        'Mọi tài khoản mới tạo hoặc vừa liên kết Google OAuth đều mặc định TẮT quyền xử lý AI (ai_processing_enabled = False).',
        'Việc kết nối Google OAuth (gmail.readonly, gmail.compose) CHỈ phục vụ đồng bộ, đọc thư và soạn/gửi email thủ công — hoàn toàn không đồng nghĩa với việc đồng ý cho AI đọc nội dung thư.',
        'Khi chưa bật Opt-in, API AI bị chặn ở backend trước khi gọi provider. Nếu provider Cloud đang tắt, yêu cầu bật Opt-in bị từ chối và API trả HTTP 503; nếu AI đang bật nhưng chưa có Opt-in hiện hành, API trả HTTP 403.',
        'Mọi thao tác Bật (OPT_IN) hoặc Tắt (OPT_OUT) được ghi nhận thành bản ghi bất biến trong lịch sử đồng ý kèm user_id, hành động, policy_version và timestamp UTC.',
      ],
    },
    {
      icon: Bot,
      title: '2. Các tác vụ AI được thực hiện khi bạn Opt-in',
      items: [
        'Khi AI được bật trong cấu hình đã công bố và bạn đã Opt-in: tóm tắt/phân loại email và trích xuất action items, deadlines.',
        'Khi AI được bật trong cấu hình đã công bố và bạn đã Opt-in: gợi ý phản hồi, tạo bản nháp theo ngữ cảnh thư và Persona.',
        'Voice-to-Mail nhận diện giọng nói trong trình duyệt; việc trau chuốt bằng AI chỉ khả dụng khi provider được bật và bạn đã Opt-in.',
        'Trong cấu hình Cloud hiện tại khi AI bị tắt, các tác vụ trên không khả dụng; người dùng vẫn đọc, soạn và gửi email thủ công.',
      ],
    },
    {
      icon: Cpu,
      title: '3. Minh bạch chế độ chạy thực tế (Ollama / Mock / Cloud AI)',
      items: [
        providerStatement,
        'Nếu dùng Ollama hosted, nội dung email được gửi tới máy chủ từ xa qua HTTPS sau khi Opt-in; không được gọi đó là AI local trên máy người dùng. URL endpoint không được công khai trên trang này.',
        'Mock provider chỉ dành cho development/testing và bị từ chối trong Cloud; lỗi Ollama trên Cloud trả HTTP 503, không tự chuyển sang Mock hay provider khác.',
        'Thông tin nhà cung cấp và các bên xử lý phải được cập nhật công khai trước khi mở Opt-in cho một provider mới.',
      ],
    },
    {
      icon: LockKeyhole,
      title: '4. An toàn Prompt & Tắt bất kỳ lúc nào',
      items: [
        'Nội dung email luôn được cô lập như dữ liệu không tin cậy (Untrusted Data) trong system prompt nhằm hạn chế tấn công Prompt Injection.',
        'Bạn có thể tắt AI trong trang Hồ sơ cá nhân (/profile) hoặc Tài khoản kết nối (/settings/accounts). Khi AI đang bị tắt hoặc chưa xác minh, đồng bộ, đọc và gửi email thủ công vẫn hoạt động bình thường.',
      ],
    },
  ]

  return (
    <LegalLayout
      title="Chính sách & Minh bạch Xử lý AI"
      subtitle="Giải thích rõ cơ chế AI Opt-in mặc định TẮT, các tác vụ phân tích email, sự khác biệt giữa Ollama nội bộ và Cloud AI, cùng dấu vết kiểm soát đồng ý."
      badgeLabel="Minh bạch Trí tuệ Nhân tạo"
      icon={Bot}
      policyId="ai_processing"
    >
      <div className="legal-callout glass-panel" style={{ marginBottom: 16 }}>
        <ShieldCheck size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
        <strong>Trạng thái triển khai thực tế:</strong> AI Provider = <code>{provider}</code> ·{' '}
        <strong>
          {aiDisabled
            ? 'AI unavailable/disabled'
            : disclosure.ai_status === 'development_mock'
            ? 'Mock development only (không phải AI thật)'
            : 'Đã cấu hình, chưa health-check'}
        </strong>{' '}
        ·{' '}
        Yêu cầu Opt-in: <strong>Bắt buộc</strong>
      </div>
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
    </LegalLayout>
  )
}
