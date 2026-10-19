import React from 'react'

export default function CategoryBadge({ category }) {
  const getCategoryConfig = () => {
    switch (category?.toUpperCase()) {
      case 'DEADLINE':
        return { icon: '⏰', bg: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }
      case 'MEETING':
        return { icon: '📅', bg: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }
      case 'TASK':
        return { icon: '📋', bg: 'rgba(168, 85, 247, 0.15)', color: '#c084fc' }
      case 'APPROVAL':
        return { icon: '✍️', bg: 'rgba(236, 72, 153, 0.15)', color: '#f472b6' }
      case 'NEED_REPLY':
        return { icon: '💬', bg: 'rgba(14, 165, 233, 0.15)', color: '#38bdf8' }
      case 'IMPORTANT':
        return { icon: '⭐', bg: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' }
      case 'NOTIFICATION':
        return { icon: '🔔', bg: 'rgba(100, 116, 139, 0.2)', color: '#94a3b8' }
      case 'PROMOTION':
        return { icon: '🏷️', bg: 'rgba(71, 85, 105, 0.2)', color: '#64748b' }
      default:
        return { icon: '📁', bg: 'rgba(255, 255, 255, 0.08)', color: '#cbd5e1' }
    }
  }

  const c = getCategoryConfig()

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '3px 8px',
        borderRadius: 'var(--radius-sm)',
        fontSize: '11px',
        fontWeight: 600,
        background: c.bg,
        color: c.color,
        border: '1px solid rgba(255, 255, 255, 0.06)',
      }}
    >
      <span>{c.icon}</span>
      <span>{category?.replace('_', ' ')}</span>
    </span>
  )
}
