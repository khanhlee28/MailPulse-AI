import React from 'react'
import { Paperclip, Star } from 'lucide-react'

// Generate harmonious persistent pastel gradient for sender avatar
function getAvatarGradient(nameOrEmail = '') {
  const gradients = [
    'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)',
    'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
    'linear-gradient(135deg, #10b981 0%, #14b8a6 100%)',
    'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
    'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
    'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
  ]
  let hash = 0
  const str = nameOrEmail || 'User'
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  const index = Math.abs(hash) % gradients.length
  return gradients[index]
}

function getInitials(nameOrEmail = '') {
  if (!nameOrEmail) return 'U'
  const clean = nameOrEmail.split('@')[0].trim()
  const parts = clean.split(/[ ._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return clean.slice(0, 2).toUpperCase()
}

export default function EmailListItem({ email, isSelected = false, onClick }) {
  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    try {
      const d = new Date(dateStr)
      const now = new Date()
      const isToday = d.toDateString() === now.toDateString()
      if (isToday) {
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
      const yesterday = new Date(now)
      yesterday.setDate(yesterday.getDate() - 1)
      if (d.toDateString() === yesterday.toDateString()) {
        return 'Hôm qua'
      }
      return d.toLocaleDateString([], { month: 'numeric', day: 'numeric' })
    } catch {
      return ''
    }
  }

  const senderDisplay = email.sender_name || email.sender_email?.split('@')[0] || 'Unknown'
  const initials = getInitials(email.sender_name || email.sender_email)
  const avatarBg = getAvatarGradient(email.sender_email || email.sender_name)

  const priorityConfig = {
    CRITICAL: { label: 'Khẩn cấp', bg: 'var(--danger-subtle)', color: 'var(--danger)' },
    HIGH: { label: 'Ưu tiên', bg: 'var(--warning-subtle)', color: 'var(--warning)' },
    MEDIUM: { label: 'Trung bình', bg: 'var(--accent-subtle)', color: 'var(--accent-primary)' },
    LOW: { label: 'Bình thường', bg: 'var(--bg-surface-subtle)', color: 'var(--text-dim)' },
  }

  const categoryLabels = {
    WORK: 'Công việc',
    ACTION_REQUIRED: 'Cần xử lý',
    MEETING: 'Lịch họp',
    INVOICE: 'Tài chính',
    NEWSLETTER: 'Bản tin',
    NOTIFICATION: 'Thông báo',
    PERSONAL: 'Cá nhân',
    SPAM: 'Rác',
  }

  const priorityInfo = email.priority_level ? priorityConfig[email.priority_level] : null
  const categoryLabel = email.primary_category ? (categoryLabels[email.primary_category] || email.primary_category.replace('_', ' ')) : null

  return (
    <div
      onClick={onClick}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        padding: '12px 14px',
        margin: '4px 8px',
        borderRadius: '12px',
        cursor: 'pointer',
        backgroundColor: isSelected
          ? 'var(--accent-subtle)'
          : email.is_read
          ? 'transparent'
          : 'var(--glass-surface-elevated)',
        border: isSelected
          ? '1px solid var(--accent-primary)'
          : '1px solid var(--glass-border-subtle)',
        boxShadow: isSelected
          ? '0 4px 14px rgba(99, 102, 241, 0.18)'
          : email.is_read
          ? 'none'
          : '0 2px 6px rgba(0, 0, 0, 0.03)',
        transition: 'all var(--transition-normal)',
        userSelect: 'none',
      }}
      onMouseEnter={(e) => {
        if (!isSelected) {
          e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
          e.currentTarget.style.borderColor = 'var(--border-strong)'
          e.currentTarget.style.transform = 'translateY(-1px)'
        }
      }}
      onMouseLeave={(e) => {
        if (!isSelected) {
          e.currentTarget.style.backgroundColor = email.is_read
            ? 'transparent'
            : 'var(--glass-surface-elevated)'
          e.currentTarget.style.borderColor = 'var(--glass-border-subtle)'
          e.currentTarget.style.transform = 'translateY(0)'
        }
      }}
    >
      {/* Active selection bar indicator on left */}
      {isSelected && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: '8px',
            bottom: '8px',
            width: '3.5px',
            borderRadius: '0 3px 3px 0',
            backgroundColor: 'var(--accent-primary)',
          }}
        />
      )}

      {/* Row 1: Avatar + Sender Name + Timestamp + Star */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0, flex: 1 }}>
          {/* Avatar */}
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: avatarBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: 700,
              flexShrink: 0,
              boxShadow: '0 2px 5px rgba(0,0,0,0.15)',
            }}
          >
            {initials}
          </div>

          {/* Sender */}
          <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                fontSize: '13px',
                fontWeight: email.is_read ? 500 : 700,
                color: email.is_read ? 'var(--text-secondary)' : 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={email.sender_email}
            >
              {senderDisplay}
            </span>

            {/* Unread Glowing Pulse Dot */}
            {!email.is_read && (
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--accent-primary)',
                  boxShadow: '0 0 6px var(--accent-glow)',
                  flexShrink: 0,
                }}
              />
            )}
          </div>
        </div>

        {/* Right meta: Star & Date */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          {email.is_starred && (
            <Star size={13} fill="#fbbf24" color="#fbbf24" style={{ flexShrink: 0 }} />
          )}
          <span
            style={{
              fontSize: '11px',
              color: email.is_read ? 'var(--text-dim)' : 'var(--text-muted)',
              fontWeight: email.is_read ? 400 : 600,
            }}
          >
            {formatDate(email.received_at)}
          </span>
        </div>
      </div>

      {/* Row 2: Subject */}
      <div
        style={{
          fontSize: '13px',
          fontWeight: email.is_read ? 500 : 700,
          color: email.is_read ? 'var(--text-primary)' : 'var(--text-primary)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          lineHeight: '1.3',
        }}
      >
        {email.subject || '(Không có tiêu đề)'}
      </div>

      {/* Row 3: Snippet (1-2 lines preview) */}
      <div
        style={{
          fontSize: '12px',
          color: 'var(--text-muted)',
          lineHeight: '1.4',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          wordBreak: 'break-word',
        }}
      >
        {email.snippet || '(Không có nội dung tóm tắt)'}
      </div>

      {/* Row 4: Intelligent Badges (Priority, Category, Account, Attachment) */}
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '5px', marginTop: '2px' }}>
        {priorityInfo && email.priority_level !== 'LOW' && (
          <span
            style={{
              fontSize: '10px',
              padding: '1px 6px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: priorityInfo.bg,
              color: priorityInfo.color,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            {priorityInfo.label}
          </span>
        )}

        {categoryLabel && (
          <span
            style={{
              fontSize: '10px',
              padding: '1px 6px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
              fontWeight: 500,
            }}
          >
            {categoryLabel}
          </span>
        )}

        {email.has_attachment && (
          <span
            style={{
              fontSize: '10px',
              padding: '1px 5px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--bg-surface-subtle)',
              color: 'var(--text-dim)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '2px',
            }}
            title="Có tệp đính kèm"
          >
            <Paperclip size={10} />
          </span>
        )}

        {email.account_email && (
          <span
            style={{
              fontSize: '9.5px',
              color: 'var(--text-dim)',
              marginLeft: 'auto',
              maxWidth: '110px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={email.account_email}
          >
            {email.account_email.split('@')[0]}
          </span>
        )}
      </div>
    </div>
  )
}
