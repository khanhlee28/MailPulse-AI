import React, { useState, useEffect, useMemo } from 'react'
import {
  Sparkles,
  Reply,
  ReplyAll,
  Forward,
  Star,
  Paperclip,
  Clock,
  RotateCw,
  Mail,
  ExternalLink,
  ArrowLeft,
  X,
  FileText,
  CheckCircle2,
  Download,
} from 'lucide-react'
import { emailService } from '../services/emailService'
import { analysisService } from '../services/analysisService'
import AnalysisPanel from './AnalysisPanel'
import EmailComposer from './EmailComposer'
import Logo from './Logo'
import { sanitizeEmailHtml } from '../utils/sanitizeEmailHtml'

// Generate pastel gradient for sender avatar
function getAvatarGradient(nameOrEmail = '') {
  const gradients = [
    'linear-gradient(135deg, #48664c 0%, #8ea17f 100%)',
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

export default function ReadingStudio({
  messageId,
  accounts = [],
  onClose,
  onEmailUpdated,
}) {
  const [email, setEmail] = useState(null)
  const [thread, setThread] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [viewMode, setViewMode] = useState('html') // 'html' or 'text'
  const [composerOpen, setComposerOpen] = useState(false)
  const [composerDraft, setComposerDraft] = useState(null)
  const [remoteImagesEnabled, setRemoteImagesEnabled] = useState(false)
  const safeEmailBody = useMemo(
    () => sanitizeEmailHtml(email?.body_html || ''),
    [email?.body_html]
  )
  const hasRemoteImages = safeEmailBody.includes('data-mailpulse-remote-')

  // Load message detail whenever messageId changes
  useEffect(() => {
    if (!messageId) {
      setEmail(null)
      setThread(null)
      setAnalysis(null)
      setComposerOpen(false)
      setRemoteImagesEnabled(false)
      return
    }

    let isMounted = true
    setRemoteImagesEnabled(false)
    async function loadData() {
      setIsLoading(true)
      setError(null)
      setComposerOpen(false)

      try {
        const emailData = await emailService.getEmailDetail(messageId)
        if (!isMounted) return
        setEmail(emailData)

        // Try load analysis
        try {
          const analysisData = await analysisService.getEmailAnalysis(messageId)
          if (isMounted) setAnalysis(analysisData)
        } catch {
          if (isMounted) setAnalysis(null)
        }

        // Try load thread
        if (emailData.thread_id) {
          try {
            const threadData = await emailService.getThreadDetail(emailData.thread_id)
            if (isMounted) setThread(threadData)
          } catch {
            // thread optional
          }
        }
      } catch (err) {
        if (!isMounted) return
        console.error('Failed to load email detail:', err)
        setError(err.response?.data?.detail || 'Không thể tải nội dung email.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadData()
    return () => {
      isMounted = false
    }
  }, [messageId])

  // Listen for 'R' shortcut to open reply composer
  useEffect(() => {
    const handleReplyShortcut = (e) => {
      if (email && e.detail?.emailId === email.id) {
        handleOpenReply()
      }
    }
    window.addEventListener('mailpulse:reply-shortcut', handleReplyShortcut)
    return () => window.removeEventListener('mailpulse:reply-shortcut', handleReplyShortcut)
  }, [email])

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    try {
      const d = new Date(dateStr)
      return d.toLocaleString('vi-VN', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  const sanitizeHtmlForIframe = (rawHtml, allowRemoteImages) => {
    if (!rawHtml) return ''
    const safeBody = sanitizeEmailHtml(rawHtml, { allowRemoteImages })
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${allowRemoteImages ? 'https: http: ' : ''}data: cid:; style-src 'unsafe-inline'; font-src https: data:;">
          <style>
            :root {
              color-scheme: light dark;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              color: #0f172a;
              background-color: transparent;
              line-height: 1.65;
              padding: 16px;
              margin: 0;
              word-break: break-word;
              font-size: 14px;
            }
            @media (prefers-color-scheme: dark) {
              body {
                color: #e2e8f0;
              }
            }
            a { color: #294b36; text-decoration: underline; }
            img { max-width: 100%; height: auto; border-radius: 6px; }
            table { max-width: 100%; border-collapse: collapse; }
            blockquote {
              margin: 12px 0;
              padding-left: 12px;
              border-left: 3px solid #48664c;
              color: #64748b;
            }
          </style>
        </head>
        <body>${safeBody}</body>
      </html>
    `
  }

  const handleOpenReply = () => {
    if (!email) return
    const subj = email.subject?.startsWith('Re:') ? email.subject : `Re: ${email.subject || ''}`
    setComposerDraft({
      connected_account_id: email.connected_account_id ?? email.account_id,
      to_recipients: email.sender_email,
      cc_recipients: '',
      bcc_recipients: '',
      subject: subj,
      body_plain: '',
      in_reply_to_message_id: email.gmail_message_id,
      thread_id: email.thread_id,
      source: 'reply',
    })
    setComposerOpen(true)
  }

  const handleOpenReplyAll = () => {
    if (!email) return
    const subj = email.subject?.startsWith('Re:') ? email.subject : `Re: ${email.subject || ''}`
    const otherRecipients = [email.recipient ?? email.to_addresses, email.cc ?? email.cc_addresses].filter(Boolean).join(', ')
    setComposerDraft({
      connected_account_id: email.connected_account_id ?? email.account_id,
      to_recipients: email.sender_email,
      cc_recipients: otherRecipients,
      bcc_recipients: '',
      subject: subj,
      body_plain: '',
      in_reply_to_message_id: email.gmail_message_id,
      thread_id: email.thread_id,
      source: 'reply_all',
    })
    setComposerOpen(true)
  }

  const handleOpenForward = () => {
    if (!email) return
    const subj = email.subject?.startsWith('Fwd:') ? email.subject : `Fwd: ${email.subject || ''}`
    const sentAtText = formatDate(email.internal_date || email.received_at)
    const recipientsText = email.recipient ?? email.to_addresses ?? ''
    const bodyContent = email.body_plain || email.body_text || email.snippet || ''
    const fwdHeader = `\n\n---------- Thư chuyển tiếp ---------\nTừ: ${email.sender_name || email.sender_email}\nNgày: ${sentAtText}\nTiêu đề: ${email.subject}\nĐến: ${recipientsText}\n\n${bodyContent}`
    setComposerDraft({
      connected_account_id: email.connected_account_id ?? email.account_id,
      to_recipients: '',
      cc_recipients: '',
      bcc_recipients: '',
      subject: subj,
      body_plain: fwdHeader,
      in_reply_to_message_id: null,
      thread_id: null,
      source: 'forward',
    })
    setComposerOpen(true)
  }

  const handleOpenAiReply = (suggestedIntent = '', preferredTone = '') => {
    if (!email) return
    const subj = email.subject?.startsWith('Re:') ? email.subject : `Re: ${email.subject || ''}`
    setComposerDraft({
      connected_account_id: email.connected_account_id ?? email.account_id,
      to_recipients: email.sender_email,
      cc_recipients: '',
      bcc_recipients: '',
      subject: subj,
      body_plain: '',
      in_reply_to_message_id: email.gmail_message_id,
      thread_id: email.thread_id,
      source: 'reply',
      user_intent: suggestedIntent || '',
      preferred_tone: preferredTone || '',
    })
    setComposerOpen(true)
  }

  // =========================================================================
  // STATE 1: NO EMAIL SELECTED (Luxurious Empty State)
  // =========================================================================
  if (!messageId) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          padding: '40px 24px',
          textAlign: 'center',
          backgroundColor: 'var(--bg-surface)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Subtle ambient background glow */}
        <div
          style={{
            position: 'absolute',
            width: '320px',
            height: '320px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
            pointerEvents: 'none',
            opacity: 0.6,
          }}
        />

        {/* 3D Origami Watermark Emblem */}
        <div
          style={{
            transform: 'scale(1.2)',
            marginBottom: '20px',
            filter: 'drop-shadow(0 8px 24px var(--accent-glow))',
          }}
        >
          <Logo collapsed={true} size="lg" />
        </div>

        <h3
          style={{
            fontSize: '18px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            margin: '0 0 8px 0',
            letterSpacing: '-0.02em',
          }}
        >
          Không có email nào được chọn
        </h3>

        <p
          style={{
            fontSize: '13px',
            color: 'var(--text-muted)',
            maxWidth: '340px',
            lineHeight: '1.6',
            margin: '0 0 24px 0',
          }}
        >
          Chọn một thư từ danh sách bên trái để đọc nội dung đầy đủ, theo dõi việc cần làm và kích hoạt trợ lý AI thông minh.
        </p>

        {/* Feature Highlights Pills */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            maxWidth: '320px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '8px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              textAlign: 'left',
            }}
          >
            <Sparkles size={14} color="var(--accent-primary)" />
            <span>Tóm tắt & chấm điểm ưu tiên tự động</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '8px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              textAlign: 'left',
            }}
          >
            <CheckCircle2 size={14} color="var(--success)" />
            <span>Trích xuất checklist việc cần làm tức thì</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '8px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              textAlign: 'left',
            }}
          >
            <Clock size={14} color="var(--warning)" />
            <span>Phát hiện lịch hẹn & đếm ngược hạn chót</span>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // STATE 2: LOADING SKELETON
  // =========================================================================
  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          padding: '24px 28px',
          backgroundColor: 'var(--bg-surface)',
          gap: '18px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ height: '32px', width: '200px', borderRadius: '6px', background: 'var(--bg-surface-elevated)' }} />
          <div style={{ height: '32px', width: '120px', borderRadius: '6px', background: 'var(--bg-surface-elevated)' }} />
        </div>
        <div style={{ height: '24px', width: '70%', borderRadius: '6px', background: 'var(--bg-surface-elevated)' }} />
        <div style={{ height: '60px', borderRadius: '8px', background: 'var(--bg-surface-elevated)' }} />
        <div style={{ height: '140px', borderRadius: '12px', background: 'var(--bg-surface-elevated)' }} />
        <div style={{ flex: 1, borderRadius: '8px', background: 'var(--bg-surface-elevated)' }} />
      </div>
    )
  }

  // =========================================================================
  // STATE 3: ERROR
  // =========================================================================
  if (error || !email) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          padding: '40px 24px',
          textAlign: 'center',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div style={{ fontSize: '32px', marginBottom: '12px' }}>⚠️</div>
        <h4 style={{ color: 'var(--danger)', fontSize: '16px', margin: '0 0 8px 0' }}>
          Không thể tải email
        </h4>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', maxWidth: '300px', margin: '0 0 16px 0' }}>
          {error || 'Email không tồn tại hoặc đã bị xóa.'}
        </p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '7px 16px',
              borderRadius: 'var(--radius-xs)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            Quay lại danh sách
          </button>
        )}
      </div>
    )
  }

  // =========================================================================
  // STATE 4: ACTIVE EMAIL DETAIL VIEW
  // =========================================================================
  const senderInitials = getInitials(email.sender_name || email.sender_email)
  const avatarBg = getAvatarGradient(email.sender_email || email.sender_name)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'var(--bg-surface)',
        overflow: 'hidden',
      }}
    >
      {/* =====================================================================
          TOP ACTION TOOLBAR (Apple Glassmorphism)
          ===================================================================== */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          borderBottom: '1px solid var(--glass-border-subtle)',
          backgroundColor: 'var(--glass-surface-subtle)',
          flexShrink: 0,
          gap: '12px',
        }}
      >
        {/* Left actions: Back (for small screens), Star, Close */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '8px',
                border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: 'var(--shadow-xs)',
                transition: 'all var(--transition-fast)',
              }}
              title="Quay lại danh sách hộp thư (Phím Esc)"
            >
              <ArrowLeft size={14} />
              <span>Quay lại hộp thư</span>
              <kbd style={{ fontSize: '10px', padding: '1px 5px', borderRadius: '4px', background: 'var(--bg-surface-subtle)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>Esc</kbd>
            </button>
          )}

          {email.is_starred && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11.5px',
                color: '#f59e0b',
                padding: '4px 10px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'rgba(245, 158, 11, 0.12)',
                border: '1px solid rgba(245, 158, 11, 0.25)',
                fontWeight: 600,
              }}
            >
              <Star size={12} fill="#f59e0b" />
              <span>Đã gắn sao</span>
            </span>
          )}
        </div>

        {/* Right actions: View mode + Reply + AI Smart Reply */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* HTML / Text toggle */}
          {email.body_html && (
            <div
              style={{
                display: 'flex',
                backgroundColor: 'var(--bg-surface-subtle)',
                borderRadius: 'var(--radius-full)',
                padding: '2px',
                border: '1px solid var(--glass-border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('html')}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  border: 'none',
                  backgroundColor: viewMode === 'html' ? 'var(--bg-surface)' : 'transparent',
                  color: viewMode === 'html' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '11px',
                  fontWeight: 600,
                  boxShadow: viewMode === 'html' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all var(--transition-fast)',
                }}
              >
                HTML
              </button>
              <button
                type="button"
                onClick={() => setViewMode('text')}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  border: 'none',
                  backgroundColor: viewMode === 'text' ? 'var(--bg-surface)' : 'transparent',
                  color: viewMode === 'text' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '11px',
                  fontWeight: 600,
                  boxShadow: viewMode === 'text' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all var(--transition-fast)',
                }}
              >
                Văn bản
              </button>
            </div>
          )}

          {/* Quick Action Buttons */}
          <button
            type="button"
            onClick={handleOpenReply}
            style={{
              padding: '6px 13px',
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--glass-border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: 'var(--shadow-xs)',
              transition: 'all var(--transition-fast)',
            }}
          >
            <Reply size={13} />
            <span>Trả lời</span>
          </button>

          <button
            type="button"
            onClick={handleOpenForward}
            style={{
              padding: '6px 13px',
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--glass-border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              fontSize: '12px',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: 'var(--shadow-xs)',
              transition: 'all var(--transition-fast)',
            }}
          >
            <Forward size={13} />
            <span>Chuyển tiếp</span>
          </button>

          {/* AI Smart Reply Button */}
          <button
            type="button"
            onClick={() => handleOpenAiReply()}
            style={{
              padding: '6px 15px',
              borderRadius: 'var(--radius-full)',
              border: 'none',
              background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-hover) 100%)',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 10px var(--accent-glow)',
              transition: 'all var(--transition-fast)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)'
              e.currentTarget.style.boxShadow = '0 4px 14px var(--accent-glow)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = '0 2px 10px var(--accent-glow)'
            }}
          >
            <Sparkles size={13} />
            <span>AI Smart Reply</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          SCROLLABLE EMAIL READING CANVAS
          ===================================================================== */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '24px 28px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        {/* Email Subject Headline */}
        <div>
          <h1
            style={{
              fontSize: '19px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: '0 0 8px 0',
              lineHeight: '1.4',
              letterSpacing: '-0.01em',
            }}
          >
            {email.subject || '(Không có tiêu đề)'}
          </h1>

          {/* Tags */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            {email.primary_category && (
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--accent-subtle)',
                  color: 'var(--accent-primary)',
                  fontWeight: 600,
                }}
              >
                {email.primary_category.replace('_', ' ')}
              </span>
            )}

            {email.priority_level && email.priority_level !== 'LOW' && (
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor:
                    email.priority_level === 'CRITICAL' ? 'var(--danger-subtle)' : 'var(--warning-subtle)',
                  color: email.priority_level === 'CRITICAL' ? 'var(--danger)' : 'var(--warning)',
                  fontWeight: 600,
                }}
              >
                Ưu tiên: {email.priority_level}
              </span>
            )}
          </div>
        </div>

        {/* Sender & Recipients Card */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: avatarBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {senderInitials}
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {email.sender_name || email.sender_email}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
                  &lt;{email.sender_email}&gt;
                </span>
              </div>
              <span style={{ fontSize: '11.5px', color: 'var(--text-dim)', flexShrink: 0 }}>
                {formatDate(email.internal_date || email.received_at)}
              </span>
            </div>

            {(email.recipient || email.to_addresses) && (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                <span style={{ color: 'var(--text-dim)' }}>Đến: </span>
                <span>{email.recipient || email.to_addresses}</span>
              </div>
            )}

            {(email.cc || email.cc_addresses) && (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                <span style={{ color: 'var(--text-dim)' }}>Cc: </span>
                <span>{email.cc || email.cc_addresses}</span>
              </div>
            )}

            {email.account_email && (
              <div style={{ marginTop: '2px' }}>
                <span
                  style={{
                    fontSize: '10.5px',
                    backgroundColor: 'var(--bg-surface-subtle)',
                    border: '1px solid var(--border-subtle)',
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-pill)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Hộp thư: {email.account_email}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Attachments Section */}
        {email.attachments && email.attachments.length > 0 && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '12px',
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--glass-border-subtle)',
              boxShadow: 'var(--shadow-xs)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Paperclip size={13} color="var(--accent-primary)" />
              <span>Tệp đính kèm ({email.attachments.length})</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {email.attachments.map((att) => {
                const ext = att.filename?.split('.').pop()?.toUpperCase() || 'FILE'
                const isPdf = ext === 'PDF'
                const isDoc = ['DOC', 'DOCX'].includes(ext)
                const isSheet = ['XLS', 'XLSX', 'CSV'].includes(ext)
                const isImg = ['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP'].includes(ext)
                const badgeColor = isPdf ? '#ef4444' : isDoc ? '#3b82f6' : isSheet ? '#10b981' : isImg ? '#8b5cf6' : 'var(--text-muted)'

                return (
                  <div
                    key={att.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 12px',
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      fontSize: '12px',
                      boxShadow: 'var(--shadow-xs)',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        padding: '1px 5px',
                        borderRadius: '4px',
                        backgroundColor: `${badgeColor}18`,
                        color: badgeColor,
                      }}
                    >
                      {ext}
                    </span>
                    <span
                      style={{
                        color: 'var(--text-primary)',
                        fontWeight: 500,
                        maxWidth: '180px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={att.filename}
                    >
                      {att.filename}
                    </span>
                    <span style={{ color: 'var(--text-dim)', fontSize: '11px' }}>
                      ({formatFileSize(att.size_bytes ?? att.file_size)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        // Direct download or notify
                        const dummyLink = document.createElement('a')
                        dummyLink.href = `data:${att.mime_type || 'application/octet-stream'};charset=utf-8,${encodeURIComponent(att.filename)}`
                        dummyLink.download = att.filename
                        document.body.appendChild(dummyLink)
                        dummyLink.click()
                        document.body.removeChild(dummyLink)
                      }}
                      title="Tải tệp này xuống"
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                        alignItems: 'center',
                        color: 'var(--accent-primary)',
                        transition: 'opacity var(--transition-fast)',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.75' }}
                      onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
                    >
                      <Download size={13} />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* AI Intelligence Spotlight Panel */}
        <div>
          <AnalysisPanel
            messageId={messageId}
            analysis={analysis}
            onAnalysisUpdated={(data) => setAnalysis(data)}
            onOpenSmartReply={(intent, tone) => handleOpenAiReply(intent, tone)}
          />
        </div>

        {/* Email Body Viewer (Auto-resized Iframe & Clean Typography) */}
        <div
          style={{
            borderRadius: '14px',
            border: '1px solid var(--glass-border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.03)',
            overflow: 'hidden',
            minHeight: '220px',
          }}
        >
          {viewMode === 'html' && email.body_html ? (
            <>
              {hasRemoteImages && (
                <div className="email-remote-images-notice">
                  <span>Hình ảnh bên ngoài đang bị chặn để bảo vệ quyền riêng tư của bạn.</span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setRemoteImagesEnabled((enabled) => !enabled)}
                  >
                    {remoteImagesEnabled ? 'Ẩn hình ảnh' : 'Hiển thị hình ảnh'}
                  </button>
                </div>
              )}
              <iframe
                title="Email Body"
                srcDoc={sanitizeHtmlForIframe(email.body_html, remoteImagesEnabled)}
                sandbox="allow-same-origin"
                scrolling="no"
                onLoad={(e) => {
                  try {
                    const doc = e.target.contentWindow?.document
                    if (doc && doc.body) {
                      const scrollH = doc.body.scrollHeight || doc.documentElement.scrollHeight
                      e.target.style.height = `${Math.max(scrollH + 30, 320)}px`
                    }
                  } catch (err) {
                    e.target.style.height = '600px'
                  }
                }}
                style={{
                  width: '100%',
                  minHeight: '360px',
                  border: 'none',
                  display: 'block',
                  transition: 'height 0.2s ease',
                }}
              />
            </>
          ) : (
            <pre
              style={{
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontFamily: 'inherit',
                color: 'var(--text-primary)',
                fontSize: '13.5px',
                lineHeight: '1.7',
                margin: 0,
                padding: '20px 24px',
              }}
            >
              {email.body_plain || email.body_text || email.snippet || '(Không có nội dung văn bản)'}
            </pre>
          )}
        </div>

        {/* Quick Smart Reply Suggestion Chips */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-surface-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <Sparkles size={13} color="var(--accent-primary)" />
            <span>Gợi ý phản hồi nhanh 1 chạm:</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => handleOpenAiReply('Xác nhận đã nhận thông tin và sẽ phản hồi chi tiết sớm')}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
            >
              👍 "Tôi đã nhận thông tin, sẽ xử lý sớm"
            </button>

            <button
              type="button"
              onClick={() => handleOpenAiReply('Đồng ý hoàn toàn với kế hoạch và tiến độ đã đề xuất')}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
            >
              🤝 "Đồng ý với các điều khoản đã trao đổi"
            </button>

            <button
              type="button"
              onClick={() => handleOpenAiReply('Yêu cầu cung cấp thêm tài liệu chi tiết trước khi xác nhận')}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
            >
              📄 "Xin gửi thêm tài liệu chi tiết"
            </button>
          </div>
        </div>

        {/* Inline Composer (When user clicks Reply / Smart Reply) */}
        {composerOpen && (
          <div
            style={{
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--accent-primary)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <div
              style={{
                padding: '10px 16px',
                backgroundColor: 'var(--accent-subtle)',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent-primary)' }}>
                {composerDraft?.source === 'reply' ? 'Soạn phản hồi nhanh' : 'Soạn email'}
              </span>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={15} />
              </button>
            </div>

            <EmailComposer
              isInline={true}
              messageId={messageId}
              accounts={accounts}
              initialDraft={composerDraft}
              onDiscard={() => setComposerOpen(false)}
              onSent={() => {
                setComposerOpen(false)
                alert('Email đã được gửi thành công!')
              }}
            />
          </div>
        )}

        {/* Thread History Accordion if multiple messages */}
        {thread && thread.messages && thread.messages.length > 1 && (
          <div
            style={{
              padding: '16px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <h4 style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
              Lịch sử luồng thư ({thread.messages.length} thư)
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {thread.messages.map((m) => {
                const isCurrent = m.id === email.id
                return (
                  <div
                    key={m.id}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: isCurrent ? 'var(--accent-subtle)' : 'var(--bg-surface)',
                      border: isCurrent ? '1px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {m.sender_name || m.sender_email}
                      </span>
                      <span style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {m.snippet}
                      </span>
                    </div>
                    {isCurrent ? (
                      <span style={{ fontSize: '10px', color: 'var(--accent-primary)', fontWeight: 600 }}>
                        Đang xem
                      </span>
                    ) : (
                      <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                        {formatDate(m.internal_date || m.received_at)}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
