import React from 'react'

export default function AccountFilter({ accounts = [], selectedAccountId, onSelectAccount }) {
  return (
    <div className="account-filter-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <label style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-dim)', fontWeight: 600 }}>
        Gmail Accounts
      </label>
      
      <button
        type="button"
        onClick={() => onSelectAccount(null)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderRadius: 'var(--radius-sm)',
          background: selectedAccountId === null ? 'var(--accent-subtle)' : 'transparent',
          border: selectedAccountId === null ? '1px solid var(--primary)' : '1px solid transparent',
          color: selectedAccountId === null ? 'var(--accent-text-subtle)' : 'var(--text-muted)',
          cursor: 'pointer',
          fontSize: '13px',
          textAlign: 'left',
          width: '100%',
          transition: 'all 0.15s ease'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>📬</span>
          <span style={{ fontWeight: selectedAccountId === null ? 600 : 400 }}>All Inboxes</span>
        </span>
        <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: '4px' }}>
          {accounts.length}
        </span>
      </button>

      {accounts.map((acc) => {
        const isSelected = selectedAccountId === acc.id
        return (
          <button
            key={acc.id}
            type="button"
            onClick={() => onSelectAccount(acc.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
              background: isSelected ? 'var(--accent-subtle)' : 'transparent',
              border: isSelected ? '1px solid var(--primary)' : '1px solid transparent',
              color: isSelected ? 'var(--accent-text-subtle)' : 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: '13px',
              textAlign: 'left',
              width: '100%',
              transition: 'all 0.15s ease'
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: acc.connection_status === 'connected' ? 'var(--success)' : 'var(--danger)', flexShrink: 0 }}></span>
              <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', fontWeight: isSelected ? 600 : 400 }}>
                {acc.email_address}
              </span>
            </span>
            {acc.is_default && (
              <span style={{ fontSize: '10px', color: 'var(--primary-text)', background: 'var(--primary)', padding: '1px 5px', borderRadius: '4px', flexShrink: 0 }}>
                Default
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
