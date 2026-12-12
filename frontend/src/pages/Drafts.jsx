import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  PenSquare,
  Trash2,
  FileEdit,
  Sparkles,
  Mail,
  Clock,
  Send,
  AlertCircle,
  FileText,
} from 'lucide-react'
import draftService from '../services/draftService'

export default function Drafts() {
  const navigate = useNavigate()
  const [drafts, setDrafts] = useState([])
  const [activeTab, setActiveTab] = useState('all') // all, local_draft, gmail_draft, sent
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    fetchDrafts()
  }, [activeTab])

  const fetchDrafts = async () => {
    setIsLoading(true)
    setErrorMessage('')
    try {
      const params = activeTab === 'all' ? {} : { status: activeTab }
      const data = await draftService.listDrafts(params)
      setDrafts(data.drafts || [])
    } catch (err) {
      setErrorMessage(err.response?.data?.detail || 'Không thể tải danh sách bản nháp.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (id, e) => {
    e.stopPropagation()
    if (!window.confirm('Bạn có chắc chắn muốn xóa bản nháp này?')) return
    try {
      await draftService.deleteDraft(id)
      fetchDrafts()
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xóa bản nháp.')
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'sent':
        return (
          <span
            style={{
              backgroundColor: 'var(--success-subtle)',
              color: 'var(--success)',
              padding: '3px 8px',
              borderRadius: 'var(--radius-pill)',
              fontSize: '11px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Send size={11} />
            ĐÃ GỬI
          </span>
        )
      case 'gmail_draft':
        return (
          <span
            style={{
              backgroundColor: 'var(--warning-subtle)',
              color: 'var(--warning)',
              padding: '3px 8px',
              borderRadius: 'var(--radius-pill)',
              fontSize: '11px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Clock size={11} />
            GMAIL DRAFT
          </span>
        )
      case 'delivery_unknown':
        return (
          <span
            style={{
              backgroundColor: 'var(--warning-subtle)',
              color: 'var(--warning)',
              padding: '3px 8px',
              borderRadius: 'var(--radius-pill)',
              fontSize: '11px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <AlertCircle size={11} />
            KIỂM TRA GMAIL ĐÃ GỬI
          </span>
        )
      default:
        return (
          <span
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              color: 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
              padding: '3px 8px',
              borderRadius: 'var(--radius-pill)',
              fontSize: '11px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <FileText size={11} />
            LOCAL DRAFT
          </span>
        )
    }
  }

  return (
    <div style={{ flex: 1, padding: '32px 28px', maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '28px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '22px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: 0,
              letterSpacing: '-0.02em',
            }}
          >
            Quản lý Bản nháp & Lịch sử
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', margin: '6px 0 0 0' }}>
            Theo dõi trạng thái các thư nháp trên hệ thống MailPulse và đồng bộ trên Gmail.
          </p>
        </div>
        <button
          onClick={() => navigate('/compose')}
          style={{
            padding: '9px 18px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-text)',
            fontSize: '13.5px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: 'var(--shadow-sm)',
            transition: 'background-color var(--transition-fast)',
          }}
        >
          <PenSquare size={16} />
          Soạn thư mới
        </button>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '6px',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: '22px',
        }}
      >
        {[
          { id: 'all', label: 'Tất cả' },
          { id: 'local_draft', label: 'Bản nháp cục bộ' },
          { id: 'gmail_draft', label: 'Đã lưu Gmail' },
          { id: 'delivery_unknown', label: 'Cần kiểm tra' },
          { id: 'sent', label: 'Đã gửi' },
        ].map((tab) => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '10px 16px',
                border: 'none',
                background: 'none',
                borderBottom: active ? '2px solid var(--accent-primary)' : '2px solid transparent',
                color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                fontWeight: active ? 600 : 500,
                fontSize: '13.5px',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
                marginBottom: '-1px',
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {errorMessage && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--danger-subtle)',
            color: 'var(--danger)',
            border: '1px solid var(--border-danger)',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '20px',
            fontSize: '13.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <AlertCircle size={16} />
          {errorMessage}
        </div>
      )}

      {/* Drafts List */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-dim)', fontSize: '14px' }}>
          Đang tải danh sách bản nháp...
        </div>
      ) : drafts.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '70px 24px',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--accent-subtle)',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            <FileText size={24} />
          </div>
          <h3 style={{ margin: '0 0 6px 0', color: 'var(--text-primary)', fontSize: '16px', fontWeight: 600 }}>
            Chưa có bản nháp nào
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', marginBottom: '20px', maxWidth: '400px', margin: '0 auto 20px' }}>
            Hãy bắt đầu soạn một email mới để lưu lại bản nháp hoặc đồng bộ lên Gmail.
          </p>
          <button
            onClick={() => navigate('/compose')}
            style={{
              padding: '9px 18px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-text)',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <PenSquare size={15} />
            Soạn thư ngay
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {drafts.map((d) => (
            <div
              key={d.id}
              onClick={() => navigate(`/compose?draft_id=${d.id}`)}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-focus)'
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-subtle)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flex: 1, minWidth: 0, marginRight: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, fontSize: '14.5px', color: 'var(--text-primary)' }}>
                    {d.subject || '(Không có tiêu đề)'}
                  </span>
                  {getStatusBadge(d.status)}
                  {d.ai_generated && (
                    <span
                      style={{
                        backgroundColor: 'var(--accent-subtle)',
                        color: 'var(--accent-primary)',
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-pill)',
                        fontSize: '10.5px',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Sparkles size={11} />
                      AI Generated
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                  <span>
                    <strong style={{ color: 'var(--text-secondary)' }}>Đến:</strong> {d.to_recipients || '(Chưa điền)'}
                  </span>
                  <span>
                    <strong style={{ color: 'var(--text-secondary)' }}>Từ:</strong> {d.sender_email || 'Tài khoản mặc định'}
                  </span>
                  <span>
                    <strong style={{ color: 'var(--text-secondary)' }}>Cập nhật:</strong>{' '}
                    {new Date(d.updated_at).toLocaleString('vi-VN')}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '13px',
                    color: 'var(--text-dim)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {d.body_plain || '(Không có nội dung)'}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate(`/compose?draft_id=${d.id}`)
                  }}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 'var(--radius-xs)',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <FileEdit size={13} />
                  Mở soạn
                </button>
                <button
                  type="button"
                  onClick={(e) => handleDelete(d.id, e)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 'var(--radius-xs)',
                    border: '1px solid var(--border-danger)',
                    backgroundColor: 'var(--danger-subtle)',
                    color: 'var(--danger)',
                    fontSize: '12.5px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <Trash2 size={13} />
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
