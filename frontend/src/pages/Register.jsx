import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, Eye, EyeOff, UserPlus, AlertCircle, Sparkles } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import BetaDataWarning from '../components/BetaDataWarning'
import useAuthConfig from '../hooks/useAuthConfig'
import api from '../services/api'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const { config, configLoading, configError } = useAuthConfig()
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [pending, setPending] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('mailpulse_registration') || 'null') } catch { return null }
  })
  const [verificationCode, setVerificationCode] = useState('')
  const [notice, setNotice] = useState('')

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
      const result = await register({
        email: formData.email,
        invite_code: config?.invite_required ? formData.inviteCode.trim() : undefined,
        accept_terms: acceptTerms,
        password: formData.password,
        confirm_password: formData.confirmPassword,
        full_name: formData.fullName,
      })
      if (result.verification_required) {
        const next = { email: formData.email.trim().toLowerCase(), registration_token: result.registration_token, resendAt: Date.now() + result.resend_after * 1000 }
        sessionStorage.setItem('mailpulse_registration', JSON.stringify(next))
        setPending(next)
        setFormData({ fullName: '', email: '', inviteCode: '', password: '', confirmPassword: '' })
        setNotice(result.message)
      } else {
        navigate('/profile', { replace: true })
      }
    } catch (err) {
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

  const submitCode = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    try {
      await api.post('/auth/verify-email', { email: pending.email, registration_token: pending.registration_token, code: verificationCode })
      sessionStorage.removeItem('mailpulse_registration')
      navigate('/login', { replace: true, state: { notice: 'Email đã được xác minh. Bạn có thể đăng nhập.' } })
    } catch (err) {
      setError(typeof err.response?.data?.detail === 'string' ? err.response.data.detail : 'Không thể xác minh mã. Vui lòng thử lại.')
    } finally { setIsLoading(false) }
  }

  const resendCode = async () => {
    if (Date.now() < pending.resendAt) {
      setError('Vui lòng chờ đủ 60 giây trước khi gửi lại mã.')
      return
    }
    setIsLoading(true)
    setError('')
    try {
      const { data } = await api.post('/auth/resend-verification', { email: pending.email, registration_token: pending.registration_token })
      const next = { ...pending, resendAt: Date.now() + 60000 }
      sessionStorage.setItem('mailpulse_registration', JSON.stringify(next))
      setPending(next)
      setVerificationCode('')
      setNotice(data.message)
    } catch (err) {
      setError(typeof err.response?.data?.detail === 'string' ? err.response.data.detail : 'Không thể gửi lại mã.')
    } finally { setIsLoading(false) }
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
            {pending ? 'Xác minh email' : config?.invite_required ? 'Đăng ký bằng mã mời' : 'Tạo tài khoản MailPulse AI'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '6px' }}>
            {pending ? `Nhập mã gồm 6 chữ số được gửi tới ${pending.email}. Mã có hiệu lực 10 phút.` : config?.invite_required ? 'Sử dụng mã mời được cấp cho email của bạn.' : 'Đăng ký, xác minh email rồi đăng nhập để bắt đầu.'}
          </p>
        </div>

        <BetaDataWarning />
        {configError && <div className="alert alert-error" role="alert">{configError}</div>}
        {notice && <p role="status">{notice}</p>}

        {/* Error notification */}
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        {pending ? (
          <form onSubmit={submitCode}>
            <label className="form-label" htmlFor="verificationCode">Mã xác minh</label>
            <input id="verificationCode" className="form-input" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={verificationCode} onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))} />
            <button className="btn btn-primary" type="submit" disabled={isLoading} style={{ width: '100%', marginTop: 16 }}>Xác minh email</button>
            <button className="btn btn-secondary" type="button" disabled={isLoading} onClick={resendCode} style={{ width: '100%', marginTop: 12 }}>Gửi lại mã</button>
            <button className="btn btn-secondary" type="button" disabled={isLoading} onClick={() => { sessionStorage.removeItem('mailpulse_registration'); setPending(null); setNotice(''); setError('') }} style={{ width: '100%', marginTop: 12 }}>Đăng ký lại hoặc đổi email</button>
          </form>
        ) : <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="fullName">Họ tên</label>
            <div className="input-with-icon">
              <User className="left-icon" size={18} />
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Họ tên của bạn"
                className="form-input"
                value={formData.fullName}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email">Địa chỉ email</label>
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

          {config?.invite_required && <div className="form-group">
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
          </div>}

          <div className="form-group">
            <label className="form-label" htmlFor="password">Mật khẩu (ít nhất 8 ký tự)</label>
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
            <label className="form-label" htmlFor="confirmPassword">Nhập lại mật khẩu</label>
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

          {config?.public_registration_enabled && (
            <label style={{ display: 'flex', gap: 10, margin: '16px 0', fontSize: 13 }}>
              <input type="checkbox" required checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
              <span>Tôi đồng ý với <Link to="/terms" target="_blank" rel="noopener noreferrer">Điều khoản</Link> và đã đọc <Link to="/privacy" target="_blank" rel="noopener noreferrer">Chính sách quyền riêng tư</Link>.</span>
            </label>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading || configLoading || !!configError}
            style={{ width: '100%', marginTop: '8px', height: '42px', fontSize: '14px' }}
          >
            {isLoading ? (
              <>
                <div
                  className="spinner"
                  style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%' }}
                />
                Đang gửi mã xác minh…
              </>
            ) : (
              <>
                <UserPlus size={18} />
                {config?.invite_required ? 'Tạo tài khoản bằng mã mời' : 'Đăng ký và nhận mã xác minh'}
              </>
            )}
          </button>
        </form>}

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
