import React from 'react'

export default function PriorityBadge({ level, score }) {
  const getStyle = () => {
    switch (level?.toUpperCase()) {
      case 'CRITICAL':
        return {
          bg: 'rgba(239, 68, 68, 0.15)',
          color: '#f87171',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          label: 'CRITICAL',
        }
      case 'HIGH':
        return {
          bg: 'rgba(249, 115, 22, 0.15)',
          color: '#fb923c',
          border: '1px solid rgba(249, 115, 22, 0.3)',
          label: 'HIGH',
        }
      case 'MEDIUM':
        return {
          bg: 'rgba(245, 158, 11, 0.15)',
          color: '#fbbf24',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          label: 'MEDIUM',
        }
      case 'LOW':
      default:
        return {
          bg: 'rgba(16, 185, 129, 0.12)',
          color: '#34d399',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          label: 'LOW',
        }
    }
  }

  const s = getStyle()

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '3px 8px',
        borderRadius: '999px',
        fontSize: '11px',
        fontWeight: 600,
        letterSpacing: '0.02em',
        background: s.bg,
        color: s.color,
        border: s.border,
      }}
    >
      <span>●</span>
      <span>{s.label}</span>
      {score !== undefined && score !== null && (
        <span style={{ opacity: 0.85, fontWeight: 500 }}>({score})</span>
      )}
    </span>
  )
}
