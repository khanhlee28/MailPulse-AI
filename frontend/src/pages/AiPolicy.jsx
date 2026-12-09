import React from 'react'
import { Bot, Cpu, LockKeyhole, ShieldCheck, Sliders } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function AiPolicy() {
  const disclosure = usePublicDisclosure()
  const provider = disclosure.ai_provider || 'mock'

  const sections = [
    {
      icon: Sliders,
      title: '1. Nguyên tắc AI Opt-in độc lập & Mặc định TẮT',
      items: [
        'Mọi tài khoản mới tạo hoặc vừa liên kết Google OAuth đều mặc định TẮT quyền xử lý AI (ai_processing_enabled = False).',
        'Việc kết nối Google OAuth (gmail.readonly, gmail.compose) CHỈ phục vụ đồng bộ, đọc thư và soạn/gửi email thủ công — hoàn toàn không đồng nghĩa với việc đồng ý cho AI đọc nội dung thư.',
        'Khi chưa bật Opt-in, 100% API AI (phân tích từng thư, phân tích hàng loạt, Smart Reply, AI Compose) bị chặn cứng ngay tại backend với mã lỗi HTTP 403 (AI_OPT_IN_REQUIRED) trước khi tạo payload hay gọi tới mô hình.',
        'Mọi thao tác Bật (OPT_IN) hoặc Tắt (OPT_OUT) được ghi nhận thành bản ghi bất biến trong lịch sử đồng ý kèm user_id, hành động, policy_version và timestamp UTC.',
      ],
    },
    {
      icon: Bot,
      title: '2. Các tác vụ AI được thực hiện khi bạn Opt-in',
      items: [
        'Tóm tắt và phân loại email: tóm tắt ngắn nội dung, phân loại nhóm ưu tiên (DEADLINE, TASK, MEETING, APPROVAL, NEED_REPLY, NOTIFICATION...).',
        'Trích xuất công việc & hạn chót: nhận diện action items và cụm thời gian deadline để đưa vào danh sách theo dõi.',
        'Gợi ý phản hồi & soạn thư (Smart Reply / AI Compose): tạo bản nháp dựa trên nội dung thư, ngữ cảnh luồng thư ngắn và Persona bạn chọn.',
        'Trau chuốt bản nháp từ giọng nói (Voice-to-Mail): chuyển lời nói thành văn bản chạy trên trình duyệt để điền bản nháp; tùy chọn dùng AI trau chuốt câu chữ chỉ kích hoạt khi bạn đã bật AI Opt-in và bạn luôn tự duyệt trước khi gửi.',
      ],
    },
    {
      icon: Cpu,
      title: '3. Minh bạch chế độ chạy thực tế (Ollama / Mock / Cloud AI)',
      items: [
        `Nhà cung cấp AI đang cấu hình trên hệ thống hiện tại: ${provider}${disclosure.ai_endpoint ? ` — Endpoint: ${disclosure.ai_endpoint}` : ''}.`,
        'Chế độ Ollama self-hosted (AI_PROVIDER=ollama): nội dung văn bản email (cắt tối đa 4.000 ký tự khi phân tích, 3.000 ký tự khi gợi ý trả lời) được gửi qua HTTPS tới máy chủ Ollama riêng do đơn vị vận hành kiểm soát.',
        'Chế độ Mock ngoại tuyến (AI_PROVIDER=mock): sử dụng bộ luật heuristic nội bộ ngay trên backend API, không gửi nội dung email ra bất kỳ dịch vụ LLM bên ngoài nào.',
        'Cloud AI (nếu tích hợp ở phiên bản sau): sẽ được cập nhật công khai tại đây và trên trang /subprocessors kèm phiên bản chính sách mới để bạn chủ động quyết định bật/tắt lại.',
      ],
    },
    {
      icon: LockKeyhole,
      title: '4. An toàn Prompt & Tắt bất kỳ lúc nào',
      items: [
        'Nội dung email luôn được cô lập như dữ liệu không tin cậy (Untrusted Data) trong system prompt nhằm hạn chế tấn công Prompt Injection.',
        'Bạn có thể tắt AI ngay lập tức trong trang Hồ sơ cá nhân (/profile) hoặc Tài khoản kết nối (/settings/accounts). Sau khi tắt, tính năng đồng bộ, đọc và gửi email thủ công vẫn hoạt động bình thường.',
      ],
    },
  ]

  return (
    <LegalLayout
      title="Chính sách & Minh bạch Xử lý AI"
      subtitle="Giải thích rõ cơ chế AI Opt-in mặc định TẮT, các tác vụ phân tích email, sự khác biệt giữa Ollama nội bộ và Cloud AI, cùng dấu vết kiểm soát đồng ý."
      badgeLabel="Minh bạch Trí tuệ Nhân tạo"
      icon={Bot}
    >
      <div className="legal-callout glass-panel" style={{ marginBottom: 16 }}>
        <ShieldCheck size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
        <strong>Trạng thái triển khai thực tế:</strong> AI Provider = <code>{provider}</code>
        {disclosure.ai_endpoint ? (
          <>
            {' '}
            · Endpoint = <code>{disclosure.ai_endpoint}</code>
          </>
        ) : (
          ' (heuristic nội bộ trên backend)'
        )}{' '}
        · Yêu cầu Opt-in: <strong>Bắt buộc</strong>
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
