import React from 'react'
import { CheckCircle2, FileText, ShieldCheck, UserCheck, AlertTriangle } from 'lucide-react'
import LegalLayout, { usePublicDisclosure } from '../components/LegalLayout'

export default function TermsOfService() {
  const disclosure = usePublicDisclosure()

  const sections = [
    {
      icon: UserCheck,
      title: '1. Tài khoản & Phạm vi sử dụng',
      items: [
        `MailPulse AI được vận hành bởi ${disclosure.operator}. Trong giai đoạn Private Beta, quyền đăng ký chỉ mở cho các địa chỉ email có mã mời hợp lệ hoặc nằm trong danh sách được cấp phép.`,
        'Bạn chịu trách nhiệm bảo mật thông tin đăng nhập, mã mời và không chia sẻ tài khoản thử nghiệm cho bên thứ ba.',
        'Không sử dụng hệ thống để phát tán thư rác (spam), lừa đảo, tấn công hệ thống hoặc lưu trữ dữ liệu vi phạm pháp luật.',
      ],
    },
    {
      icon: ShieldCheck,
      title: '2. Quyền sở hữu dữ liệu của người dùng',
      items: [
        'Toàn bộ nội dung email đồng bộ từ Gmail, danh sách việc cần làm, persona và các bản nháp thư thuộc hoàn toàn quyền sở hữu của bạn.',
        'MailPulse AI chỉ truy cập và xử lý dữ liệu trong phạm vi kỹ thuật cần thiết để hiển thị hộp thư và thực hiện các tác vụ bạn kích hoạt.',
        'Bạn có toàn quyền ngắt kết nối Gmail hoặc xóa toàn bộ dữ liệu đã lưu bất kỳ lúc nào.',
      ],
    },
    {
      icon: CheckCircle2,
      title: '3. Trách nhiệm kiểm duyệt nội dung AI trước khi gửi',
      items: [
        'Mọi tính năng AI (tóm tắt, trích xuất deadline, Smart Reply, AI Compose) chỉ mang tính chất hỗ trợ gợi ý và bị tắt mặc định cho tới khi bạn bật Opt-in.',
        'Các mô hình ngôn ngữ có thể hiểu nhầm ngữ cảnh hoặc tạo nội dung chưa chính xác. Bạn có trách nhiệm kiểm tra kỹ người nhận (To/Cc/Bcc), tiêu đề và toàn bộ nội dung trước khi bấm nút gửi email.',
        'Hệ thống không tự động gửi email thay mặt bạn.',
      ],
    },
    {
      icon: AlertTriangle,
      title: '4. Giới hạn trách nhiệm trong giai đoạn thử nghiệm',
      items: [
        'Dịch vụ Beta được cung cấp theo hiện trạng (“as-is”) trên hạ tầng thử nghiệm, có thể tạm gián đoạn để bảo trì hoặc cập nhật bảo mật.',
        'Người dùng được khuyến cáo không kết nối hộp thư Gmail chứa thông tin tài chính, mật khẩu, hợp đồng mật hoặc dữ liệu không thể thay thế trong thời gian thử nghiệm.',
      ],
    },
  ]

  return (
    <LegalLayout
      title="Điều khoản Sử dụng"
      subtitle="Quy định về tài khoản Private Beta, quyền sở hữu dữ liệu email của người dùng và trách nhiệm kiểm duyệt trước khi gửi thư."
      badgeLabel="Điều khoản Dịch vụ"
      icon={FileText}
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
    </LegalLayout>
  )
}
