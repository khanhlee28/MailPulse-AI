import React from 'react'
import { Paperclip, Star } from 'lucide-react'

// Generate harmonious persistent pastel gradient for sender avatar
function getAvatarGradient(nameOrEmail = '') {
  const gradients = [
    'linear-gradient(135deg, #48664c 0%, #8ea17f 100%)',
    'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)',
    'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
    'linear-gradient(135deg, #10b981 0%, #14b8a6 100%)',
    'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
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

export default function EmailListItem({
  email,
  isSelected = false,
  isFocused = false,
  onClick,
  onToggleStar,
}) {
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

  // Map category to unified office pastel badge class
  const categoryConfig = {
    DEADLINE: { label: 'Deadline', badge: 'office-badge-deadline' },
    APPROVAL: { label: 'Chờ duyệt', badge: 'office-badge-approval' },
    TASK: { label: 'Công việc', badge: 'office-badge-task' },
    NEED_REPLY: { label: 'Cần trả lời', badge: 'office-badge-reply' },
    MEETING: { label: 'Lịch họp', badge: 'office-badge-meeting' },
    NOTIFICATION: { label: 'Biên lai', badge: 'office-badge-neutral' },
    PROMOTION: { label: 'Quảng cáo', badge: 'office-badge-neutral' },
    SPAM_OR_LOW_PRIORITY: { label: 'Thư rác', badge: 'office-badge-neutral' },
  }

  const catMeta = email.primary_category ? categoryConfig[email.primary_category] : null
  const isUnread = !email.is_read

  return (
    <div
      onClick={onClick}
      className={`email-flat-row ${isUnread ? 'email-flat-row--unread' : 'email-flat-row--read'} ${
        isFocused || isSelected ? 'email-flat-row--focused' : ''
      }`}
    >
      {/* Selection Left Accent Indicator */}
      {(isFocused || isSelected) && <div className="email-row-focus-indicator" />}

      {/* Column 1: Star Toggle */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          if (onToggleStar) onToggleStar(email.id, !email.is_starred)
        }}
        className="email-row-star-btn"
        title={email.is_starred ? 'Bỏ gắn sao' : 'Gắn sao email'}
      >
        <Star
          size={15}
          fill={email.is_starred ? '#f59e0b' : 'none'}
          color={email.is_starred ? '#f59e0b' : 'var(--text-dim)'}
          strokeWidth={email.is_starred ? 1.5 : 1.8}
        />
      </button>

      {/* Column 2: Sender Avatar & Name */}
      <div className="email-row-sender-col">
        {isUnread && <span className="email-unread-dot" />}
        <div className="email-row-avatar" style={{ background: avatarBg }}>
          {initials}
        </div>
        <span className={`email-row-sender-name ${isUnread ? 'font-bold-primary' : 'font-normal-secondary'}`}>
          {senderDisplay}
        </span>
      </div>

      {/* Column 3: Subject & Snippet (Single line with ellipsis) */}
      <div className="email-row-content-col">
        <span className={`email-row-subject ${isUnread ? 'font-bold-primary' : 'font-medium-primary'}`}>
          {email.subject || '(Không có tiêu đề)'}
        </span>
        {email.snippet && (
          <span className="email-row-snippet">
            — {email.snippet}
          </span>
        )}
      </div>

      {/* Column 4: AI Category Badge (Office Pastel) */}
      <div className="email-row-badge-col">
        {catMeta && (
          <span className={`office-badge ${catMeta.badge}`} style={{ fontSize: '10px', padding: '2px 7px' }}>
            {catMeta.label}
          </span>
        )}
      </div>

      {/* Column 5: Attachment icon & Date */}
      <div className="email-row-date-col">
        {(email.has_attachments ?? email.has_attachment) && (
          <Paperclip size={13} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        )}
        <span className={`email-row-date-text ${isUnread ? 'font-semibold-primary' : 'font-normal-muted'}`}>
          {formatDate(email.internal_date || email.received_at)}
        </span>
      </div>

      <style>{`
        .email-flat-row {
          position: relative;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 16px;
          border-bottom: 1px solid var(--border-subtle);
          cursor: pointer;
          user-select: none;
          transition: background-color 0.12s ease;
          background-color: var(--bg-surface);
        }
        .email-flat-row--read {
          background-color: var(--bg-surface);
        }
        .email-flat-row--unread {
          background-color: var(--bg-surface);
        }
        .email-flat-row:hover {
          background-color: var(--bg-surface-hover);
          box-shadow: inset 0 0 0 1px var(--border-default);
        }
        .email-flat-row--focused {
          background-color: var(--accent-subtle) !important;
        }

        .email-row-focus-indicator {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background-color: var(--accent-primary);
        }

        .email-row-star-btn {
          background: transparent;
          border: none;
          padding: 3px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          border-radius: 4px;
          color: var(--text-dim);
          flex-shrink: 0;
        }
        .email-row-star-btn:hover {
          background-color: var(--bg-surface-subtle);
        }

        .email-row-sender-col {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 175px;
          min-width: 150px;
          flex-shrink: 0;
        }

        .email-unread-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: var(--accent-primary);
          flex-shrink: 0;
        }

        .email-row-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 700;
          color: #ffffff;
          flex-shrink: 0;
        }

        .email-row-sender-name {
          font-size: 12.5px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .email-row-content-col {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 6px;
          overflow: hidden;
          white-space: nowrap;
        }

        .email-row-subject {
          font-size: 13px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          flex-shrink: 0;
          max-width: 55%;
        }

        .email-row-snippet {
          font-size: 12px;
          color: var(--text-muted);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .email-row-badge-col {
          flex-shrink: 0;
          display: flex;
          align-items: center;
        }

        .email-row-date-col {
          width: 80px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
          text-align: right;
        }

        .email-row-date-text {
          font-size: 11.5px;
        }

        .font-bold-primary {
          color: var(--text-primary);
          font-weight: 700;
        }
        .font-semibold-primary {
          color: var(--text-primary);
          font-weight: 600;
        }
        .font-medium-primary {
          color: var(--text-primary);
          font-weight: 500;
        }
        .font-normal-secondary {
          color: var(--text-secondary);
          font-weight: 500;
        }
        .font-normal-muted {
          color: var(--text-muted);
          font-weight: 400;
        }

        @media (max-width: 768px) {
          .email-flat-row {
            flex-direction: column;
            align-items: stretch;
            gap: 4px;
            padding: 10px 12px;
          }
          .email-row-sender-col {
            width: 100%;
          }
          .email-row-content-col {
            max-width: 100%;
          }
          .email-row-subject {
            max-width: 100%;
          }
          .email-row-date-col {
            width: auto;
            align-self: flex-end;
            margin-top: -18px;
          }
        }
      `}</style>
    </div>
  )
}
