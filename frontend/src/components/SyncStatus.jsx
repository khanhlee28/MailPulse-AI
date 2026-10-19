import React from 'react'

export default function SyncStatus({ status, lastSyncAt, error, isSyncing }) {
  const getBadgeStyle = () => {
    if (isSyncing || status === 'syncing') {
      return {
        bg: 'rgba(59, 130, 246, 0.15)',
        color: '#60a5fa',
        border: '1px solid rgba(59, 130, 246, 0.3)',
        dot: '#3b82f6',
        label: 'Syncing...',
      }
    }
    if (status === 'error' || error) {
      return {
        bg: 'var(--danger-bg)',
        color: 'var(--danger)',
        border: '1px solid rgba(239, 68, 68, 0.3)',
        dot: 'var(--danger)',
        label: 'Sync Error',
      }
    }
    if (status === 'completed') {
      return {
        bg: 'var(--success-bg)',
        color: 'var(--success)',
        border: '1px solid rgba(16, 185, 129, 0.3)',
        dot: 'var(--success)',
        label: 'Synced',
      }
    }
    return {
      bg: 'rgba(255, 255, 255, 0.05)',
      color: 'var(--text-dim)',
      border: '1px solid var(--border-color)',
      dot: 'var(--text-dim)',
      label: 'Idle',
    }
  }

  const badge = getBadgeStyle()

  const formatLastSync = (dateStr) => {
    if (!dateStr) return 'Never'
    try {
      const d = new Date(dateStr)
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } catch {
      return dateStr
    }
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '4px 8px',
          borderRadius: '999px',
          background: badge.bg,
          color: badge.color,
          border: badge.border,
          fontWeight: 500,
        }}
      >
        <span
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: badge.dot,
            animation: isSyncing || status === 'syncing' ? 'pulse 1.5s infinite' : 'none',
          }}
        />
        <span>{badge.label}</span>
      </div>
      {lastSyncAt && (
        <span style={{ color: 'var(--text-dim)', fontSize: '11px' }}>
          Updated {formatLastSync(lastSyncAt)}
        </span>
      )}
      {error && (
        <span style={{ color: 'var(--danger)', fontSize: '11px' }} title={error}>
          ⚠️
        </span>
      )}
    </div>
  )
}
