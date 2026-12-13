import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function BetaDataWarning() {
  return (
    <aside className="beta-data-warning" aria-label="Thông tin dịch vụ">
      <AlertTriangle size={20} aria-hidden="true" />
      <div>
        <strong>MailPulse AI — bản demo đồ án cuối kỳ.</strong>
        <p>
          Phục vụ học tập và trình bày đồ án, phi thương mại. Ưu tiên dùng dữ liệu minh họa;
          không sử dụng làm nơi lưu trữ duy nhất cho dữ liệu quan trọng. Bản demo có thể chậm hoặc gián đoạn.
          Trạng thái Gmail và AI hiện tại được công bố trong chính sách quyền riêng tư.{' '}
          <Link to="/privacy" className="beta-data-warning__link">
            Xem Chính sách quyền riêng tư
          </Link>
        </p>
      </div>
    </aside>
  )
}
