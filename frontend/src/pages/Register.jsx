import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, Eye, EyeOff, UserPlus, AlertCircle, Sparkles } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import BetaDataWarning from '../components/BetaDataWarning'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    inviteCode: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    if (error) setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Password confirmation does not match password.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      await register({
        email: formData.email,
        invite_code: formData.inviteCode.trim(),
        password: formData.password,
        confirm_password: formData.confirmPassword,
        full_name: formData.fullName,
      })
      navigate('/profile', { replace: true })
    } catch (err) {
      console.error('Registration error:', err)
      const detail = err.response?.data?.detail
      if (typeof detail === 'string') {
        setError(detail)
      } else if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg).join(', '))
      } else {
        setError('Failed to create account. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-page auth-page--register">
      <section className="auth-brand-panel">
        <div className="auth-brand-wordmark"><span><Mail size={18} /></span> MailPulse <b>AI</b></div>
        <div className="auth-brand-copy">
          <h2>Smart Email.<br />Smarter You.</h2>
          <p>Kết nối nhiều hộp thư, quản lý thông minh và để AI hỗ trợ công việc bận rộn của bạn.</p>
        </div>
        <div className="auth-brand-art" aria-hidden="true">
          <span className="auth-art-leaf auth-art-leaf--one" />
          <span className="auth-art-leaf auth-art-leaf--two" />
          <span className="auth-art-desk" />
          <span className="auth-art-device" />
        </div>
      </section>
      <div className="glass-panel animate-fade-in auth-card">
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
              background: 'linear-gradient(135deg, #294b36 0%, #48664c 100%)',
              marginBottom: '16px',
              boxShadow: '0 4px 14px rgba(41, 75, 54, 0.25)',
            }}
          >
            <Sparkles size={24} color="#ffffff" />
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            Đăng ký beta riêng tư
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '6px' }}>
            MailPulse AI hiện chỉ mở đăng ký bằng mã mời.
          </p>
        </div>

        <BetaDataWarning />

        {/* Error notification */}
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="fullName">Full Name</label>
            <div className="input-with-icon">
              <User className="left-icon" size={18} />
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Jane Doe"
                className="form-input"
                value={formData.fullName}
                onChange={handleChange}
              />
            </div>
          </div>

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
                value={formData.email}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inviteCode">Mã mời</label>
            <div className="input-with-icon">
              <Sparkles className="left-icon" size={18} />
              <input
                id="inviteCode"
                name="inviteCode"
                type="text"
                required
                autoComplete="off"
                minLength={32}
                maxLength={128}
                placeholder="Nhập mã mời được cấp cho email này"
                className="form-input"
                value={formData.inviteCode}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password (min. 8 characters)</label>
            <div className="input-with-icon">
              <Lock className="left-icon" size={18} />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="••••••••"
                className="form-input"
                value={formData.password}
                onChange={handleChange}
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="confirmPassword">Confirm Password</label>
            <div className="input-with-icon">
              <Lock className="left-icon" size={18} />
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="••••••••"
                className="form-input"
                value={formData.confirmPassword}
                onChange={handleChange}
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
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus size={18} />
                Tạo tài khoản bằng mã mời
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '13px', color: 'var(--text-muted)' }}>
          Đã có tài khoản?{' '}
          <Link to="/login" style={{ color: 'var(--accent-text-subtle)', fontWeight: '500', textDecoration: 'none' }}>
            Đăng nhập
          </Link>
        </div>
        <div className="auth-policy-links">
          <Link to="/privacy">Quyền riêng tư</Link>
          <Link to="/terms">Điều khoản</Link>
          <Link to="/ai-policy">Chính sách AI</Link>
          <Link to="/subprocessors">Bên xử lý</Link>
          <Link to="/data-retention">Lưu trữ &amp; Xóa</Link>
          <Link to="/cookie-policy">Cookie &amp; Lưu trữ</Link>
          <Link to="/security-incident">Sự cố</Link>
        </div>
      </div>
    </div>
  )
}
