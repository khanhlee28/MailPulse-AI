import { AlertTriangle } from 'lucide-react'

export default function BetaDataWarning() {
  return (
    <aside className="beta-data-warning" aria-label="Cảnh báo dữ liệu beta">
      <AlertTriangle size={20} aria-hidden="true" />
      <div>
        <strong>Beta miễn phí: dữ liệu có thể bị đặt lại hoặc mất.</strong>
        <p>
          Đây là môi trường thử nghiệm ngắn hạn, không có backup/PITR được đảm bảo.
          Không kết nối Gmail chứa thông tin nhạy cảm, thư quan trọng hoặc dữ liệu không thể thay thế.
          Chỉ tiếp tục nếu bạn đồng ý với rủi ro này.
        </p>
      </div>
    </aside>
  )
}
