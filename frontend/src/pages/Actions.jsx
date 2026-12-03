import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { actionService } from '../services/actionService'

export default function Actions() {
  const navigate = useNavigate()
  const [actions, setActions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeStatus, setActiveStatus] = useState('all') // 'all', 'pending', 'in_progress', 'completed'
  const [deletingId, setDeletingId] = useState(null)

  const loadActions = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = {}
      if (activeStatus !== 'all') {
        params.status = activeStatus
      }
      const data = await actionService.getActions(params)
      setActions(data || [])
    } catch (err) {
      console.error('Failed to load actions:', err)
    } finally {
      setIsLoading(false)
    }
  }, [activeStatus])

  useEffect(() => {
    loadActions()
  }, [loadActions])

  const handleUpdateStatus = async (actionId, newStatus) => {
    try {
      await actionService.updateStatus(actionId, newStatus)
      setActions((prev) =>
        prev.map((a) => (a.id === actionId ? { ...a, status: newStatus } : a))
      )
    } catch (err) {
      console.error('Failed to update status:', err)
    }
  }

  const handleDelete = async (actionId) => {
    if (!window.confirm('Xóa action này?')) return
    setDeletingId(actionId)
    try {
      await actionService.deleteAction(actionId)
      setActions((prev) => prev.filter((a) => a.id !== actionId))
    } catch (err) {
      console.error('Failed to delete action:', err)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-app)' }}>
      {/* Top Navbar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 24px',
          background: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/inbox')}
            style={{ fontSize: '13px', padding: '6px 12px' }}
          >
            ← Back to Inbox
          </button>
          <h1 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>📋</span> Action Center
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/deadlines')}
            style={{ fontSize: '13px', padding: '6px 12px' }}
          >
            ⏰ View Deadlines
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: '960px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Status Filter Tabs */}
          <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
            {[
              { id: 'all', label: 'All Actions' },
              { id: 'pending', label: 'Pending' },
              { id: 'in_progress', label: 'In Progress' },
              { id: 'completed', label: 'Completed' },
            ].map((tab) => {
              const active = activeStatus === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveStatus(tab.id)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: active ? '1px solid var(--primary)' : '1px solid transparent',
                    background: active ? 'var(--accent-subtle)' : 'transparent',
                    color: active ? 'var(--accent-text-subtle)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Action List */}
          {isLoading ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading action items...
            </div>
          ) : actions.length === 0 ? (
            <div className="glass-panel" style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--text-dim)' }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>🎉</div>
              <h3 style={{ color: 'var(--text-main)', fontSize: '16px', margin: '0 0 6px 0' }}>No action items found</h3>
              <p style={{ fontSize: '13px', margin: 0 }}>All caught up or no tasks matching this filter.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {actions.map((act) => (
                <div
                  key={act.id}
                  className="glass-panel"
                  style={{
                    padding: '16px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    flexWrap: 'wrap',
                    background: act.status === 'completed' ? 'rgba(30, 41, 59, 0.4)' : 'var(--bg-card)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: '240px' }}>
                    <input
                      type="checkbox"
                      checked={act.status === 'completed'}
                      onChange={(e) => handleUpdateStatus(act.id, e.target.checked ? 'completed' : 'pending')}
                      style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--success)' }}
                    />

                    <div>
                      <h4
                        style={{
                          fontSize: '14px',
                          fontWeight: 600,
                          margin: 0,
                          color: act.status === 'completed' ? 'var(--text-dim)' : 'var(--text-main)',
                          textDecoration: act.status === 'completed' ? 'line-through' : 'none',
                        }}
                      >
                        {act.title}
                      </h4>
                      {act.description && (
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                          {act.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Metadata and source link */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {act.account_email && (
                      <span style={{ fontSize: '11px', background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-dim)', padding: '2px 8px', borderRadius: '4px' }}>
                        {act.account_email.split('@')[0]}
                      </span>
                    )}

                    <select
                      value={act.status}
                      onChange={(e) => handleUpdateStatus(act.id, e.target.value)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '12px',
                        background: 'rgba(15, 23, 42, 0.6)',
                        color: 'var(--text-main)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => navigate(`/emails/${act.email_message_id}`)}
                      style={{ fontSize: '12px', padding: '4px 10px' }}
                      title="View source email"
                    >
                      View Email →
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(act.id)}
                      disabled={deletingId === act.id}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '12px',
                        border: '1px solid rgba(239, 68, 68, 0.4)',
                        background: deletingId === act.id ? 'rgba(239,68,68,0.05)' : 'rgba(239, 68, 68, 0.12)',
                        color: '#f87171',
                        cursor: deletingId === act.id ? 'not-allowed' : 'pointer',
                        transition: 'background 0.2s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.25)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.12)'}
                      title="Xóa action này"
                    >
                      {deletingId === act.id ? '...' : '🗑 Xóa'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
