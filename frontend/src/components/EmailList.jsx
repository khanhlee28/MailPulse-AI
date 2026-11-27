import React from 'react'
import { ChevronLeft, ChevronRight, Inbox, MailCheck } from 'lucide-react'
import EmailListItem from './EmailListItem'

export default function EmailList({
  emails = [],
  selectedEmailId = null,
  focusedEmailId = null,
  isLoading = false,
  page = 1,
  pageSize = 25,
  total = 0,
  onPageChange,
  onSelectEmail,
  onToggleStar,
}) {
  const totalPages = Math.ceil(total / pageSize) || 1

  if (isLoading) {
    return (
      <div style={{ padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            style={{
              height: '92px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              animation: 'pulse 1.6s infinite ease-in-out',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--border-subtle)' }} />
              <div style={{ height: '14px', width: '130px', borderRadius: '4px', background: 'var(--border-subtle)' }} />
              <div style={{ marginLeft: 'auto', height: '12px', width: '45px', borderRadius: '4px', background: 'var(--border-subtle)' }} />
            </div>
            <div style={{ height: '14px', width: '75%', borderRadius: '4px', background: 'var(--border-subtle)' }} />
            <div style={{ height: '11px', width: '90%', borderRadius: '4px', background: 'var(--border-subtle)' }} />
          </div>
        ))}
      </div>
    )
  }

  if (emails.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          padding: '40px 20px',
          textAlign: 'center',
          color: 'var(--text-muted)',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            backgroundColor: 'var(--bg-surface-subtle)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '14px',
            color: 'var(--accent-primary)',
          }}
        >
          <MailCheck size={28} />
        </div>
        <h4 style={{ color: 'var(--text-primary)', fontSize: '15px', fontWeight: 600, margin: '0 0 6px 0' }}>
          Hộp thư trống
        </h4>
        <p style={{ fontSize: '12.5px', maxWidth: '260px', margin: 0, lineHeight: '1.5', color: 'var(--text-dim)' }}>
          Không có email nào khớp với bộ lọc hoặc từ khóa tìm kiếm của bạn.
        </p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Scrollable list items */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '4px 0',
        }}
      >
        {emails.map((email) => (
          <EmailListItem
            key={email.id}
            email={email}
            isSelected={selectedEmailId === email.id}
            isFocused={focusedEmailId === email.id}
            onClick={() => onSelectEmail(email.id)}
            onToggleStar={onToggleStar}
          />
        ))}
      </div>

      {/* Pagination Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderTop: '1px solid var(--border-subtle)',
          fontSize: '12px',
          color: 'var(--text-muted)',
          backgroundColor: 'var(--bg-surface)',
          flexShrink: 0,
        }}
      >
        <div style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>
          {emails.length > 0 ? (page - 1) * pageSize + 1 : 0} - {Math.min(page * pageSize, total)} / {total}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            style={{
              padding: '4px 8px',
              fontSize: '12px',
              borderRadius: 'var(--radius-xs)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-surface)',
              color: page <= 1 ? 'var(--text-dim)' : 'var(--text-primary)',
              cursor: page <= 1 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '2px',
              transition: 'all var(--transition-fast)',
            }}
            title="Trang trước"
          >
            <ChevronLeft size={13} />
            <span>Trước</span>
          </button>

          <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', padding: '0 4px', fontWeight: 500 }}>
            {page}/{totalPages}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            style={{
              padding: '4px 8px',
              fontSize: '12px',
              borderRadius: 'var(--radius-xs)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-surface)',
              color: page >= totalPages ? 'var(--text-dim)' : 'var(--text-primary)',
              cursor: page >= totalPages ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '2px',
              transition: 'all var(--transition-fast)',
            }}
            title="Trang tiếp theo"
          >
            <span>Sau</span>
            <ChevronRight size={13} />
          </button>
        </div>
      </div>
    </div>
  )
}
