import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { deadlineService } from '../services/deadlineService'

export default function Deadlines() {
  const navigate = useNavigate()
  const [deadlines, setDeadlines] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('upcoming') // 'upcoming', 'overdue', 'completed'
  const [deletingId, setDeletingId] = useState(null)

  const loadDeadlines = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await deadlineService.getDeadlines({ status: activeTab })
      setDeadlines(data || [])
    } catch (err) {
      console.error('Failed to load deadlines:', err)
    } finally {
      setIsLoading(false)
    }
  }, [activeTab])

  useEffect(() => {
    loadDeadlines()
  }, [loadDeadlines])

  const handleUpdateStatus = async (deadlineId, newStatus) => {
    try {
      await deadlineService.updateStatus(deadlineId, newStatus)
      setDeadlines((prev) =>
        prev.map((d) => (d.id === deadlineId ? { ...d, status: newStatus } : d))
      )
    } catch (err) {
      console.error('Failed to update status:', err)
    }
  }

  const handleDelete = async (deadlineId) => {
    if (!window.confirm('Xóa deadline này?')) return
    setDeletingId(deadlineId)
    try {
      await deadlineService.deleteDeadline(deadlineId)
      setDeadlines((prev) => prev.filter((d) => d.id !== deadlineId))
    } catch (err) {
      console.error('Failed to delete deadline:', err)
    } finally {
      setDeletingId(null)
    }
  }

  const formatDeadlineDate = (dateStr) => {
    if (!dateStr) return null
    try {
      const d = new Date(dateStr)
      return d.toLocaleString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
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
            <span>⏰</span> Deadline Center
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/actions')}
            style={{ fontSize: '13px', padding: '6px 12px' }}
          >
            📋 View Actions
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: '960px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
            {[
              { id: 'upcoming', label: 'Upcoming Deadlines' },
              { id: 'overdue', label: 'Overdue' },
              { id: 'completed', label: 'Completed' },
            ].map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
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

          {/* Deadlines List */}
          {isLoading ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading deadlines...
            </div>
          ) : deadlines.length === 0 ? (
            <div className="glass-panel" style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--text-dim)' }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>🕒</div>
              <h3 style={{ color: 'var(--text-main)', fontSize: '16px', margin: '0 0 6px 0' }}>No deadlines in this view</h3>
              <p style={{ fontSize: '13px', margin: 0 }}>No deadlines matching the current filter.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {deadlines.map((dl) => (
                <div
                  key={dl.id}
                  className="glass-panel"
                  style={{
                    padding: '16px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    flexWrap: 'wrap',
                    borderLeft: activeTab === 'completed' ? '4px solid var(--success)' : '4px solid #f87171',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: '240px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '15px', fontWeight: 700, color: '#f87171' }}>
                        {formatDeadlineDate(dl.deadline_at) || dl.raw_deadline_text}
                      </span>
                      <span style={{ fontSize: '11px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', padding: '2px 6px', borderRadius: '4px' }}>
                        {dl.status.toUpperCase()}
                      </span>
                    </div>

                    <div style={{ fontSize: '13px', color: 'var(--text-main)' }}>
                      <strong>Source Context:</strong> "{dl.raw_deadline_text}"
                    </div>

                    {dl.email_subject && (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Email: {dl.email_subject}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {dl.account_email && (
                      <span style={{ fontSize: '11px', background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-dim)', padding: '2px 8px', borderRadius: '4px' }}>
                        {dl.account_email.split('@')[0]}
                      </span>
                    )}

                    <select
                      value={dl.status}
                      onChange={(e) => handleUpdateStatus(dl.id, e.target.value)}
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
                      <option value="upcoming">Upcoming</option>
                      <option value="overdue">Overdue</option>
                      <option value="completed">Completed</option>
                    </select>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => navigate(`/emails/${dl.email_message_id}`)}
                      style={{ fontSize: '12px', padding: '4px 10px' }}
                      title="View source email"
                    >
                      View Email →
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(dl.id)}
                      disabled={deletingId === dl.id}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '12px',
                        border: '1px solid rgba(239, 68, 68, 0.4)',
                        background: deletingId === dl.id ? 'rgba(239,68,68,0.05)' : 'rgba(239, 68, 68, 0.12)',
                        color: '#f87171',
                        cursor: deletingId === dl.id ? 'not-allowed' : 'pointer',
                        transition: 'background 0.2s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.25)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.12)'}
                      title="Xóa deadline này"
                    >
                      {deletingId === dl.id ? '...' : '🗑 Xóa'}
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
