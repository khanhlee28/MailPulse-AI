import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, ArrowLeft, KeyRound, CheckCircle, AlertCircle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function ForgotPassword() {
  const { forgotPassword } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [successInfo, setSuccessInfo] = useState(null)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email) {
      setError('Please enter your email address.')
      return
    }

    setIsLoading(true)
    setError('')
    setSuccessInfo(null)

    try {
      const res = await forgotPassword({ email })
      setSuccessInfo(res)
    } catch (err) {
      console.error('Forgot password error:', err)
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="glass-panel animate-fade-in" style={{ maxWidth: '440px', width: '100%', padding: '36px' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-hover) 100%)',
              marginBottom: '16px',
              boxShadow: '0 4px 14px var(--accent-glow)',
            }}
          >
            <KeyRound size={24} color="#ffffff" />
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            Forgot Password?
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '6px' }}>
            Enter your email and we'll help you reset your password
          </p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Success notification */}
        {successInfo ? (
          <div>
            <div className="alert alert-success">
              <CheckCircle size={18} style={{ flexShrink: 0 }} />
              <span>{successInfo.message}</span>
            </div>

            {successInfo.reset_token && (
              <div
                style={{
                  background: 'var(--accent-subtle)',
                  border: '1px dashed var(--accent-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '14px',
                  marginBottom: '20px',
                  fontSize: '13px',
                }}
              >
                <div style={{ color: 'var(--accent-text-subtle)', fontWeight: '600', marginBottom: '6px' }}>
                  Development Mode Reset Token:
                </div>
                <div
                  style={{
                    wordBreak: 'break-all',
                    fontFamily: 'monospace',
                    color: 'var(--text-muted)',
                    fontSize: '12px',
                    marginBottom: '12px',
                  }}
                >
                  {successInfo.reset_token}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: '100%', fontSize: '13px' }}
                  onClick={() => navigate(`/reset-password?token=${encodeURIComponent(successInfo.reset_token)}`)}
                >
                  Proceed to Reset Screen
                </button>
              </div>
            )}

            <div style={{ textAlign: 'center', marginTop: '16px' }}>
              <Link
                to="/login"
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                <ArrowLeft size={16} /> Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email address</label>
              <div className="input-with-icon">
                <Mail className="left-icon" size={18} />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading}
              style={{ width: '100%', marginTop: '8px', height: '42px', fontSize: '14px' }}
            >
              {isLoading ? (
                <>
                  <div
                    className="spinner"
                    style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%' }}
                  />
                  Sending instructions...
                </>
              ) : (
                'Send Reset Instructions'
              )}
            </button>

            <div style={{ textAlign: 'center', marginTop: '24px' }}>
              <Link
                to="/login"
                style={{
                  color: 'var(--text-muted)',
                  fontSize: '13px',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <ArrowLeft size={16} /> Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
