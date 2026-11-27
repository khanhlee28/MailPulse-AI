import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  Mail,
  CheckSquare,
  Clock,
  Star,
  TrendingUp,
  Zap,
  Brain,
  AlertCircle,
  ArrowRight,
  RotateCw,
  Inbox,
  FileText,
  Activity,
  Target,
  Bell,
  BarChart2,
  Calendar,
  CreditCard,
  CheckCircle2,
  MessageSquare,
  Megaphone,
  Trash2,
  Layers,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { analysisService } from '../services/analysisService'
import { emailService } from '../services/emailService'
import { syncService } from '../services/syncService'
import { connectedAccountService } from '../services/connectedAccountService'

// Animated counter hook
function useCounter(target, duration = 900) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!target) return
    let start = 0
    const step = target / (duration / 16)
    const timer = setInterval(() => {
      start += step
      if (start >= target) { setCount(target); clearInterval(timer) }
      else { setCount(Math.floor(start)) }
    }, 16)
    return () => clearInterval(timer)
  }, [target, duration])
  return count
}

function StatCard({ icon: Icon, label, value, color, bg, subtitle, onClick }) {
  const animated = useCounter(typeof value === 'number' ? value : 0)
  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderRadius: '14px',
        border: '1px solid var(--border-default)',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s cubic-bezier(0.16,1,0.3,1)',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={e => {
        if (!onClick) return
        e.currentTarget.style.transform = 'translateY(-3px)'
        e.currentTarget.style.boxShadow = `0 8px 24px ${color}22`
        e.currentTarget.style.borderColor = color
      }}
      onMouseLeave={e => {
        if (!onClick) return
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.boxShadow = 'none'
        e.currentTarget.style.borderColor = 'var(--border-default)'
      }}
    >
      <div style={{ position:'absolute', top:'-20px', right:'-20px', width:'80px', height:'80px', borderRadius:'50%', backgroundColor: bg, opacity: 0.6 }} />
      <div style={{ width:'42px', height:'42px', borderRadius:'12px', backgroundColor: bg, display:'flex', alignItems:'center', justifyContent:'center' }}>
        <Icon size={20} color={color} strokeWidth={2} />
      </div>
      <div>
        <div style={{ fontSize:'28px', fontWeight:700, color:'var(--text-primary)', lineHeight:1 }}>
          {typeof value === 'number' ? animated : value}
        </div>
        <div style={{ fontSize:'13px', color:'var(--text-secondary)', marginTop:'4px', fontWeight:500 }}>{label}</div>
        {subtitle && <div style={{ fontSize:'11px', color:'var(--text-dim)', marginTop:'2px' }}>{subtitle}</div>}
      </div>
      {onClick && (
        <div style={{ display:'flex', alignItems:'center', gap:'4px', fontSize:'11.5px', color: color, fontWeight:600, opacity:0.8 }}>
          Xem chi tiết <ArrowRight size={11} />
        </div>
      )}
    </div>
  )
}

function CategoryCard({ icon: Icon, title, desc, count, color, bg, borderColor, onClick }) {
  const animated = useCounter(count)
  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderRadius: '12px',
        border: `1px solid ${borderColor || 'var(--border-default)'}`,
        padding: '16px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'pointer',
        transition: 'all 0.2s cubic-bezier(0.16,1,0.3,1)',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = 'translateY(-2px)'
        e.currentTarget.style.boxShadow = `0 6px 20px ${color}20`
        e.currentTarget.style.borderColor = color
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.boxShadow = 'none'
        e.currentTarget.style.borderColor = borderColor || 'var(--border-default)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '10px',
          backgroundColor: bg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Icon size={20} color={color} strokeWidth={2} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {title}
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {desc}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0, marginLeft: '12px' }}>
        <span style={{
          fontSize: '18px',
          fontWeight: 800,
          color: count > 0 ? color : 'var(--text-dim)',
          padding: '2px 8px',
          borderRadius: '8px',
          backgroundColor: count > 0 ? bg : 'transparent',
        }}>
          {animated}
        </span>
        <ChevronRight size={15} color="var(--text-dim)" />
      </div>
    </div>
  )
}

function QuickActionCard({ icon: Icon, title, desc, gradient, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        borderRadius:'12px', background: gradient, padding:'16px',
        cursor:'pointer', transition:'all 0.2s cubic-bezier(0.16,1,0.3,1)',
        color:'#ffffff', display:'flex', flexDirection:'column', gap:'8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform='scale(1.02)'; e.currentTarget.style.boxShadow='0 8px 28px rgba(0,0,0,0.2)' }}
      onMouseLeave={e => { e.currentTarget.style.transform='scale(1)'; e.currentTarget.style.boxShadow='0 2px 8px rgba(0,0,0,0.12)' }}
    >
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
        <Icon size={20} color="rgba(255,255,255,0.9)" />
        <ArrowRight size={15} color="rgba(255,255,255,0.5)" />
      </div>
      <div>
        <div style={{ fontSize:'13.5px', fontWeight:700 }}>{title}</div>
        <div style={{ fontSize:'11.5px', opacity:0.8, marginTop:'2px' }}>{desc}</div>
      </div>
    </div>
  )
}

function RecentEmailRow({ email, onClick }) {
  const name = email.sender_name || email.sender_email || 'U'
  const initials = name.slice(0, 2).toUpperCase()
  const gradients = [
    'linear-gradient(135deg,#6366f1,#8b5cf6)',
    'linear-gradient(135deg,#3b82f6,#06b6d4)',
    'linear-gradient(135deg,#ec4899,#f43f5e)',
    'linear-gradient(135deg,#10b981,#14b8a6)',
    'linear-gradient(135deg,#f59e0b,#ea580c)',
  ]
  const hash = (email.sender_email || '').charCodeAt(0) % gradients.length
  const timeStr = email.sent_at
    ? new Date(email.sent_at).toLocaleTimeString('vi-VN', { hour:'2-digit', minute:'2-digit' })
    : ''

  return (
    <div
      onClick={() => onClick(email.id)}
      style={{
        display:'flex', alignItems:'center', gap:'12px',
        padding:'10px 16px', cursor:'pointer',
        transition:'background var(--transition-fast)',
        borderBottom:'1px solid var(--border-subtle)',
      }}
      onMouseEnter={e => e.currentTarget.style.backgroundColor='var(--bg-surface-hover)'}
      onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}
    >
      <div style={{
        width:'36px', height:'36px', borderRadius:'50%',
        background: gradients[hash], display:'flex', alignItems:'center', justifyContent:'center',
        fontSize:'12px', fontWeight:700, color:'#fff', flexShrink:0,
      }}>{initials}</div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{
          fontSize:'13px', fontWeight: email.is_read ? 400 : 600,
          color:'var(--text-primary)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
        }}>{email.subject || '(Không có tiêu đề)'}</div>
        <div style={{ fontSize:'11.5px', color:'var(--text-muted)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
          {email.sender_name || email.sender_email}
          {email.snippet ? ` — ${email.snippet.slice(0, 50)}` : ''}
        </div>
      </div>
      <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'4px', flexShrink:0 }}>
        <div style={{ fontSize:'11px', color:'var(--text-dim)' }}>{timeStr}</div>
        {!email.is_read && <div style={{ width:'7px', height:'7px', borderRadius:'50%', backgroundColor:'var(--accent-primary)' }} />}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [summary, setSummary] = useState(null)
  const [recentEmails, setRecentEmails] = useState([])
  const [accounts, setAccounts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)
  const [notification, setNotification] = useState(null)
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(t)
  }, [])

  const loadAll = useCallback(async () => {
    setIsLoading(true)
    try {
      const [s, e, a] = await Promise.allSettled([
        analysisService.getDashboardSummary(),
        emailService.getEmails({ page: 1, page_size: 7 }),
        connectedAccountService.getAccounts(),
      ])
      if (s.status === 'fulfilled') setSummary(s.value)
      if (e.status === 'fulfilled') setRecentEmails(e.value?.items || [])
      if (a.status === 'fulfilled') setAccounts(a.value || [])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  const showNotif = (type, message) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 4000)
  }

  const handleSyncNow = async () => {
    const active = accounts.filter(a => a.connection_status === 'connected' && a.sync_enabled)
    if (!active.length) {
      showNotif('warning', 'Chưa có tài khoản email kết nối. Hãy thêm tài khoản trước.')
      return
    }
    setIsSyncing(true)
    try {
      let total = 0
      for (const acc of active) {
        try {
          const r = await syncService.incrementalSync(acc.id); total += r.synced_messages || 0
        } catch {
          const r = await syncService.initialSync(acc.id); total += r.synced_messages || 0
        }
      }
      showNotif('success', `Đồng bộ thành công! Đã cập nhật ${total} thư.`)
      await loadAll()
    } catch {
      showNotif('danger', 'Đồng bộ thất bại. Kiểm tra kết nối tài khoản.')
    } finally {
      setIsSyncing(false)
    }
  }

  const h = currentTime.getHours()
  const greeting = h < 12 ? 'Chào buổi sáng' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'
  const dateStr = currentTime.toLocaleDateString('vi-VN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })
  const connectedCount = accounts.filter(a => a.connection_status === 'connected').length

  const stats = [
    { icon: Mail, label: 'Tổng email', value: summary?.total_emails ?? 0, color:'#6366f1', bg:'rgba(99,102,241,0.1)', subtitle:'trong hộp thư đến', onClick: () => navigate('/inbox') },
    { icon: AlertCircle, label: 'Chưa đọc', value: summary?.unread_emails ?? 0, color:'#f59e0b', bg:'rgba(245,158,11,0.1)', subtitle:'cần xem', onClick: () => navigate('/inbox') },
    { icon: CheckSquare, label: 'Việc cần làm', value: summary?.pending_actions ?? 0, color:'#10b981', bg:'rgba(16,185,129,0.1)', subtitle:'đang chờ xử lý', onClick: () => navigate('/actions') },
    { icon: Clock, label: 'Hạn chót', value: summary?.upcoming_deadlines ?? 0, color:'#ef4444', bg:'rgba(239,68,68,0.1)', subtitle:'trong 7 ngày tới', onClick: () => navigate('/deadlines') },
    { icon: Brain, label: 'Đã phân tích AI', value: summary?.analyzed_emails ?? 0, color:'#8b5cf6', bg:'rgba(139,92,246,0.1)', subtitle:'email được xử lý' },
    { icon: Star, label: 'Gắn sao', value: summary?.starred_emails ?? 0, color:'#f59e0b', bg:'rgba(245,158,11,0.08)', subtitle:'email quan trọng', onClick: () => navigate('/inbox') },
  ]

  const breakdown = summary?.category_breakdown || {}

  const categoryCards = [
    {
      key: 'DEADLINE',
      icon: Clock,
      title: 'Hạn chót & Deadline',
      desc: 'Cần giải quyết trước hạn',
      count: breakdown['DEADLINE'] || 0,
      color: '#ef4444',
      bg: 'rgba(239, 68, 68, 0.1)',
      borderColor: (breakdown['DEADLINE'] || 0) > 0 ? 'rgba(239, 68, 68, 0.3)' : undefined,
    },
    {
      key: 'TASK',
      icon: CheckSquare,
      title: 'Dự án & Báo cáo',
      desc: 'Công việc, báo cáo & tiến độ',
      count: breakdown['TASK'] || 0,
      color: '#3b82f6',
      bg: 'rgba(59, 130, 246, 0.1)',
      borderColor: (breakdown['TASK'] || 0) > 0 ? 'rgba(59, 130, 246, 0.3)' : undefined,
    },
    {
      key: 'MEETING',
      icon: Calendar,
      title: 'Thư mời & Lịch họp',
      desc: 'Google Meet, Zoom & hẹn gặp',
      count: breakdown['MEETING'] || 0,
      color: '#8b5cf6',
      bg: 'rgba(139, 92, 246, 0.1)',
      borderColor: (breakdown['MEETING'] || 0) > 0 ? 'rgba(139, 92, 246, 0.3)' : undefined,
    },
    {
      key: 'NOTIFICATION',
      icon: CreditCard,
      title: 'Biên lai & Giao dịch',
      desc: 'Ngân hàng, hóa đơn & tài chính',
      count: breakdown['NOTIFICATION'] || 0,
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.1)',
      borderColor: (breakdown['NOTIFICATION'] || 0) > 0 ? 'rgba(16, 185, 129, 0.3)' : undefined,
    },
    {
      key: 'APPROVAL',
      icon: ShieldCheck,
      title: 'Cần phê duyệt',
      desc: 'Trình ký & xác nhận quyết định',
      count: breakdown['APPROVAL'] || 0,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.1)',
      borderColor: (breakdown['APPROVAL'] || 0) > 0 ? 'rgba(245, 158, 11, 0.3)' : undefined,
    },
    {
      key: 'NEED_REPLY',
      icon: MessageSquare,
      title: 'Cần phản hồi',
      desc: 'Câu hỏi & trao đổi hai chiều',
      count: (summary?.need_reply_count ?? 0) || breakdown['NEED_REPLY'] || 0,
      color: '#06b6d4',
      bg: 'rgba(6, 182, 212, 0.1)',
      borderColor: ((summary?.need_reply_count ?? 0) || breakdown['NEED_REPLY'] || 0) > 0 ? 'rgba(6, 182, 212, 0.3)' : undefined,
    },
    {
      key: 'PROMOTION',
      icon: Megaphone,
      title: 'Quảng cáo & Ưu đãi',
      desc: 'Tiếp thị, tin tức & khuyến mãi',
      count: breakdown['PROMOTION'] || 0,
      color: '#ec4899',
      bg: 'rgba(236, 72, 153, 0.1)',
      borderColor: (breakdown['PROMOTION'] || 0) > 0 ? 'rgba(236, 72, 153, 0.3)' : undefined,
    },
    {
      key: 'SPAM_OR_LOW_PRIORITY',
      icon: Trash2,
      title: 'Thư rác & Ưu tiên thấp',
      desc: 'Lọc tự động, không quan trọng',
      count: breakdown['SPAM_OR_LOW_PRIORITY'] || 0,
      color: '#6b7280',
      bg: 'rgba(107, 114, 128, 0.1)',
      borderColor: (breakdown['SPAM_OR_LOW_PRIORITY'] || 0) > 0 ? 'rgba(107, 114, 128, 0.3)' : undefined,
    },
  ]

  return (
    <div style={{ padding:'24px 28px', display:'flex', flexDirection:'column', gap:'24px', maxWidth:'1280px', margin:'0 auto', width:'100%' }}>

      {/* Notification banner */}
      {notification && (
        <div style={{
          padding:'12px 16px', borderRadius:'10px', fontSize:'13px', fontWeight:500,
          display:'flex', alignItems:'center', gap:'8px',
          backgroundColor: notification.type === 'success' ? 'var(--success-bg)' : notification.type === 'danger' ? 'var(--danger-bg)' : 'var(--warning-bg)',
          color: notification.type === 'success' ? 'var(--success)' : notification.type === 'danger' ? 'var(--danger)' : 'var(--warning)',
          border: `1px solid ${notification.type === 'success' ? 'var(--success-border)' : notification.type === 'danger' ? 'var(--danger-border)' : 'var(--warning-border)'}`,
        }}>
          <Activity size={15} />{notification.message}
        </div>
      )}

      {/* Hero Header */}
      <div style={{
        background: 'linear-gradient(135deg,#4f46e5 0%,#7c3aed 50%,#db2777 100%)',
        borderRadius:'16px', padding:'28px 32px', color:'#fff',
        position:'relative', overflow:'hidden',
      }}>
        <div style={{ position:'absolute', top:'-40px', right:'-40px', width:'220px', height:'220px', borderRadius:'50%', background:'rgba(255,255,255,0.06)' }} />
        <div style={{ position:'absolute', bottom:'-60px', right:'160px', width:'160px', height:'160px', borderRadius:'50%', background:'rgba(255,255,255,0.04)' }} />

        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'16px' }}>
          <div>
            <div style={{ fontSize:'12.5px', opacity:0.75, marginBottom:'4px' }}>{dateStr}</div>
            <h1 style={{ fontSize:'26px', fontWeight:700, margin:0 }}>
              {greeting}, {(user?.full_name || 'bạn').split(' ').pop()} 👋
            </h1>
            <p style={{ margin:'8px 0 0', opacity:0.85, fontSize:'14px' }}>
              {(summary?.unread_emails ?? 0) > 0
                ? `Bạn có ${summary.unread_emails} thư chưa đọc và ${summary?.pending_actions ?? 0} việc đang chờ xử lý.`
                : 'Hộp thư sạch sẽ — bạn đang kiểm soát mọi thứ rất tốt! 🎉'}
            </p>
          </div>
          <div style={{ display:'flex', gap:'10px', flexWrap:'wrap' }}>
            <button
              onClick={handleSyncNow} disabled={isSyncing}
              style={{
                padding:'9px 18px', borderRadius:'10px',
                border:'1px solid rgba(255,255,255,0.35)', background:'rgba(255,255,255,0.15)',
                color:'#fff', fontSize:'13px', fontWeight:600, cursor: isSyncing ? 'not-allowed' : 'pointer',
                display:'flex', alignItems:'center', gap:'7px', backdropFilter:'blur(8px)',
                transition:'all 0.15s ease',
              }}
            >
              <RotateCw size={14} style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
              {isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
            </button>
            <button
              onClick={() => navigate('/inbox')}
              style={{
                padding:'9px 18px', borderRadius:'10px', border:'none',
                background:'#fff', color:'#4f46e5', fontSize:'13px', fontWeight:700,
                cursor:'pointer', display:'flex', alignItems:'center', gap:'7px',
                transition:'all 0.15s ease',
              }}
            >
              <Inbox size={14} /> Mở hộp thư
            </button>
          </div>
        </div>

        <div style={{ display:'flex', gap:'10px', marginTop:'20px', flexWrap:'wrap' }}>
          <div style={{ background:'rgba(255,255,255,0.15)', backdropFilter:'blur(8px)', borderRadius:'999px', padding:'4px 14px', fontSize:'12px', display:'flex', alignItems:'center', gap:'6px' }}>
            <div style={{ width:'7px', height:'7px', borderRadius:'50%', backgroundColor: connectedCount > 0 ? '#4ade80' : '#f87171' }} />
            {connectedCount} tài khoản kết nối
          </div>
          <div style={{ background:'rgba(255,255,255,0.15)', backdropFilter:'blur(8px)', borderRadius:'999px', padding:'4px 14px', fontSize:'12px', display:'flex', alignItems:'center', gap:'6px' }}>
            <Brain size={11} />
            AI: {summary?.analyzed_emails ?? 0} email đã phân tích
          </div>
          <div style={{ background:'rgba(255,255,255,0.15)', backdropFilter:'blur(8px)', borderRadius:'999px', padding:'4px 14px', fontSize:'12px', display:'flex', alignItems:'center', gap:'6px' }}>
            <Bell size={11} />
            {summary?.upcoming_deadlines ?? 0} deadline sắp tới
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div>
        <h2 style={{ fontSize:'14px', fontWeight:700, color:'var(--text-primary)', margin:'0 0 12px', display:'flex', alignItems:'center', gap:'8px' }}>
          <BarChart2 size={15} color="var(--accent-primary)" />
          Tổng quan hoạt động
        </h2>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(175px,1fr))', gap:'12px' }}>
          {stats.map((s, i) => <StatCard key={i} {...s} />)}
        </div>
      </div>

      {/* AI Category Breakdown Section */}
      <div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'8px', margin:'0 0 14px' }}>
          <div>
            <h2 style={{ fontSize:'15px', fontWeight:700, color:'var(--text-primary)', margin:0, display:'flex', alignItems:'center', gap:'8px' }}>
              <Sparkles size={16} color="var(--accent-primary)" />
              Phân loại thông minh bởi AI
            </h2>
            <p style={{ fontSize:'12px', color:'var(--text-dim)', margin:'3px 0 0' }}>
              Tự động phân nhóm email theo mục đích: Hạn chót, Dự án/Báo cáo, Thư mời họp, Giao dịch ngân hàng & Quảng cáo
            </p>
          </div>
          <button
            onClick={() => navigate('/inbox')}
            style={{
              background:'none', border:'none', color:'var(--accent-primary)',
              fontSize:'12.5px', fontWeight:600, cursor:'pointer',
              display:'flex', alignItems:'center', gap:'4px'
            }}
          >
            Mở toàn bộ hộp thư <ArrowRight size={13} />
          </button>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(250px,1fr))', gap:'12px' }}>
          {categoryCards.map((cat, idx) => (
            <CategoryCard
              key={idx}
              {...cat}
              onClick={() => navigate(`/inbox?category=${cat.key}`)}
            />
          ))}
        </div>
      </div>

      {/* Main 2-col layout */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:'20px' }}>

        {/* Recent Emails */}
        <div style={{ backgroundColor:'var(--bg-surface)', borderRadius:'14px', border:'1px solid var(--border-default)', overflow:'hidden' }}>
          <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--border-subtle)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div style={{ fontSize:'14px', fontWeight:700, color:'var(--text-primary)', display:'flex', alignItems:'center', gap:'8px' }}>
              <Mail size={15} color="var(--accent-primary)" />Email gần đây
            </div>
            <button
              onClick={() => navigate('/inbox')}
              style={{ background:'none', border:'none', color:'var(--accent-primary)', fontSize:'12px', cursor:'pointer', display:'flex', alignItems:'center', gap:'4px', fontWeight:600 }}
            >
              Xem tất cả <ArrowRight size={12} />
            </button>
          </div>
          {isLoading ? (
            <div style={{ padding:'40px', textAlign:'center', color:'var(--text-dim)', fontSize:'13px' }}>
              <RotateCw size={20} style={{ animation:'spin 1s linear infinite', margin:'0 auto 8px', display:'block' }} />
              Đang tải...
            </div>
          ) : recentEmails.length === 0 ? (
            <div style={{ padding:'40px', textAlign:'center', color:'var(--text-dim)', fontSize:'13px' }}>
              <Inbox size={32} style={{ margin:'0 auto 12px', display:'block', opacity:0.35 }} />
              Hộp thư trống. Nhấn <strong>"Đồng bộ ngay"</strong> để tải email.
            </div>
          ) : (
            recentEmails.map(email => (
              <RecentEmailRow key={email.id} email={email} onClick={(id) => navigate(`/inbox?selected=${id}`)} />
            ))
          )}
        </div>

        {/* Right Panel */}
        <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>

          {/* Quick Actions */}
          <div style={{ backgroundColor:'var(--bg-surface)', borderRadius:'14px', border:'1px solid var(--border-default)', overflow:'hidden' }}>
            <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--border-subtle)', fontSize:'13.5px', fontWeight:700, color:'var(--text-primary)', display:'flex', alignItems:'center', gap:'8px' }}>
              <Zap size={14} color="var(--accent-primary)" />Thao tác nhanh
            </div>
            <div style={{ padding:'12px', display:'flex', flexDirection:'column', gap:'8px' }}>
              <QuickActionCard icon={FileText} title="Soạn thư mới" desc="Viết & gửi email ngay" gradient="linear-gradient(135deg,#6366f1,#8b5cf6)" onClick={() => navigate('/compose')} />
              <QuickActionCard icon={CheckSquare} title="Việc cần làm" desc={`${summary?.pending_actions ?? 0} hành động đang chờ`} gradient="linear-gradient(135deg,#10b981,#0891b2)" onClick={() => navigate('/actions')} />
              <QuickActionCard icon={Clock} title="Hạn chót" desc={`${summary?.upcoming_deadlines ?? 0} deadline sắp tới`} gradient="linear-gradient(135deg,#f59e0b,#ef4444)" onClick={() => navigate('/deadlines')} />
              <QuickActionCard icon={Sparkles} title="Phong cách AI" desc="Cấu hình Persona" gradient="linear-gradient(135deg,#db2777,#9333ea)" onClick={() => navigate('/personas')} />
            </div>
          </div>

          {/* AI Engine Status */}
          <div style={{
            borderRadius:'14px',
            background:'linear-gradient(135deg,#1e1b4b 0%,#312e81 100%)',
            padding:'18px', color:'#fff', position:'relative', overflow:'hidden',
          }}>
            <div style={{ position:'absolute', top:'-30px', right:'-30px', width:'100px', height:'100px', borderRadius:'50%', background:'rgba(139,92,246,0.2)' }} />
            <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'12px', display:'flex', alignItems:'center', gap:'8px' }}>
              <Brain size={15} color="#a78bfa" />Trạng thái AI Engine
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:'9px' }}>
              {[
                { label:'Nhà cung cấp', value:'AI local (Ollama)', valueColor:'#a78bfa' },
                { label:'Emails phân tích', value: summary?.analyzed_emails ?? 0 },
                { label:'Việc cần làm', value: summary?.pending_actions ?? 0 },
                { label:'Deadlines', value: summary?.upcoming_deadlines ?? 0, valueColor: (summary?.upcoming_deadlines ?? 0) > 0 ? '#f87171' : '#4ade80' },
              ].map((row, i) => (
                <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontSize:'12px', opacity:0.75 }}>{row.label}</span>
                  <span style={{ fontSize:'12px', fontWeight:600, color: row.valueColor || '#fff' }}>{row.value}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => navigate('/inbox')}
              style={{
                marginTop:'14px', width:'100%', padding:'8px', borderRadius:'8px',
                border:'1px solid rgba(139,92,246,0.4)', background:'rgba(139,92,246,0.2)',
                color:'#c4b5fd', fontSize:'12px', fontWeight:600, cursor:'pointer',
                display:'flex', alignItems:'center', justifyContent:'center', gap:'6px',
                transition:'all 0.15s ease',
              }}
            >
              <Target size={13} />Phân tích email ngay
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }
      `}</style>
    </div>
  )
}
