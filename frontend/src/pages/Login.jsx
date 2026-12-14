import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, LogIn, AlertCircle, Sparkles, Zap } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import AuthService from '../services/authService'
import BetaDataWarning from '../components/BetaDataWarning'
import useAuthConfig from '../hooks/useAuthConfig'
import { consumeOAuthProof, createOAuthProof, storeOAuthProof } from '../utils/oauth'

export default function Login() {
  const { login, quickLogin, completeGoogleLogin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/inbox'
  const { config, configLoading, configError } = useAuthConfig()
  const [acceptTerms, setAcceptTerms] = useState(false)

  const [formData, setFormData] = useState({ email: '', password: '', inviteCode: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const googleCallbackHandled = useRef(false)

  // Handle Google OAuth callback parameters
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const googleState = params.get('google_state')
    const googleStatus = params.get('google')
    const googleError = params.get('google_error')

    if (googleError) {
      const callbackState = params.get('google_state')
      if (callbackState) consumeOAuthProof('login', callbackState)
      const errorMessages = {
        consent_denied: 'Bạn đã hủy hoặc từ chối quyền truy cập Google.',
        invalid_or_expired_state: 'Phiên Google đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.',
      }
      setError(errorMessages[googleError] || 'Đăng nhập Google thất bại. Vui lòng thử lại.')
      navigate('/login', { replace: true, state: location.state })
    } else if (googleStatus === 'complete' && googleState && !googleCallbackHandled.current) {
      googleCallbackHandled.current = true
      setIsLoading(true)
      navigate('/login', { replace: true, state: location.state })
      const proof = consumeOAuthProof('login', googleState)
      if (!proof) {
        setError('Không tìm thấy phiên trình duyệt ban đầu. Vui lòng bắt đầu đăng nhập lại.')
        setIsLoading(false)
        return
      }
      completeGoogleLogin({
        state: googleState,
        browser_nonce: proof.browser_nonce,
        code_verifier: proof.code_verifier,
        invite_code: proof.invite_code,
        accept_terms: proof.accept_terms,
      })
        .then(() => navigate(from, { replace: true }))
        .catch((err) => {
          setError(err.response?.data?.detail || 'Đăng nhập Google thất bại. Vui lòng thử lại.')
        })
        .finally(() => setIsLoading(false))
    }
  }, [location.search, navigate, from, completeGoogleLogin, location.state])

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    if (error) setError('')
  }

  const handleGoogleSignIn = async () => {
    if (config?.public_registration_enabled && !acceptTerms) {
      setError('Vui lòng đồng ý Điều khoản và đọc Chính sách quyền riêng tư trước khi tiếp tục với Google.')
      return
    }
    setIsLoading(true)
    setError('')
    let flowState
    try {
      const proof = await createOAuthProof()
      const res = await AuthService.getGoogleLoginUrl(proof)
      if (res && res.authorization_url) {
        flowState = res.state
        storeOAuthProof('login', flowState, {
          ...proof,
          invite_code: formData.inviteCode.trim() || undefined,
          accept_terms: acceptTerms,
        })
        window.location.href = res.authorization_url
      } else {
        throw new Error('No authorization URL returned')
      }
    } catch {
      if (flowState) consumeOAuthProof('login', flowState)
      setError('Không thể bắt đầu đăng nhập Google. Vui lòng thử lại.')
      setIsLoading(false)
    }
  }

  const handleQuickLogin = async () => {
    setIsLoading(true)
    setError('')
    try {
      await quickLogin()
      navigate(from, { replace: true })
    } catch (err) {
      setError('Đăng nhập nhanh thất bại. Vui lòng thử lại.')
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.email || !formData.password) {
      setError('Vui lòng điền đầy đủ email và mật khẩu.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      await login({
        email: formData.email,
        password: formData.password,
      })
      navigate(from, { replace: true })
    } catch (err) {
      const detail = err.response?.data?.detail
      if (typeof detail === 'string') {
        setError(detail)
      } else if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg).join(', '))
      } else {
        setError('Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-page auth-page--login">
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
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #294b36 0%, #48664c 100%)',
              marginBottom: '14px',
              boxShadow: '0 4px 14px rgba(41, 75, 54, 0.25)',
            }}
          >
            <Sparkles size={24} color="#ffffff" />
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            Chào mừng trở lại
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '6px' }}>
            {config?.password_auth_enabled ? 'Đăng nhập vào MailPulse AI' : 'Đăng nhập hoặc tạo tài khoản bằng Google'}
          </p>
        </div>

        <BetaDataWarning />
        {location.state?.notice && <p role="status">{location.state.notice}</p>}
        {configError && <p role="alert">{configError}</p>}

        {/* Error notification */}
        {error && (
          <div className="alert alert-error" style={{ marginBottom: '16px' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Google Sign-In Button */}
        {config?.invite_required && <div className="form-group">
          <label className="form-label" htmlFor="googleInviteCode">
            Mã mời (chỉ cần khi tạo tài khoản Google mới)
          </label>
          <div className="input-with-icon">
            <Sparkles className="left-icon" size={18} />
            <input
              id="googleInviteCode"
              name="inviteCode"
              type="password"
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
        {config?.public_registration_enabled && (
          <label style={{ display: 'flex', gap: 10, margin: '16px 0', fontSize: 13 }}>
            <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
            <span>Khi tạo tài khoản Google mới, tôi đồng ý với <Link to="/terms">Điều khoản</Link> và đã đọc <Link to="/privacy">Chính sách quyền riêng tư</Link>.</span>
          </label>
        )}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoading || configLoading || !!configError || !config?.google_signin_available}
          style={{
            width: '100%',
            height: '44px',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            fontWeight: '600',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            borderRadius: '12px',
            cursor: 'pointer',
            marginBottom: '12px',
            boxShadow: 'var(--shadow-sm)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface)')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
          </svg>
          Tiếp tục với Google
        </button>

        {/* Demo login is available only in development; the backend also requires explicit configuration. */}
        {import.meta.env.DEV && <button
          type="button"
          onClick={handleQuickLogin}
          disabled={isLoading}
          style={{
            width: '100%',
            height: '38px',
            backgroundColor: 'var(--accent-subtle)',
            color: 'var(--accent-text-subtle)',
            border: '1px solid var(--accent-border)',
            fontWeight: '600',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            borderRadius: '12px',
            cursor: 'pointer',
            marginBottom: '20px',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--accent-border)'
            e.currentTarget.style.color = '#ffffff'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--accent-subtle)'
            e.currentTarget.style.color = 'var(--accent-text-subtle)'
          }}
        >
          <Zap size={15} color="var(--accent-primary)" />
          Đăng nhập demo (local)
        </button>}

        {/* Divider */}
        {config?.password_auth_enabled && <>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-default)' }} />
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            hoặc đăng nhập thủ công
          </span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-default)' }} />
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email</label>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label className="form-label" htmlFor="password" style={{ margin: 0 }}>Mật khẩu</label>
              <Link
                to="/forgot-password"
                style={{ fontSize: '12px', color: 'var(--accent-text-subtle)', textDecoration: 'none' }}
              >
                Quên mật khẩu?
              </Link>
            </div>
            <div className="input-with-icon">
              <Lock className="left-icon" size={18} />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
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
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading}
            style={{ width: '100%', marginTop: '8px', height: '42px', fontSize: '14px', borderRadius: '12px' }}
          >
            {isLoading ? (
              <>
                <div
                  className="spinner"
                  style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%' }}
                />
                Đang xử lý...
              </>
            ) : (
              <>
                <LogIn size={18} />
                Đăng nhập
              </>
            )}
          </button>
        </form>
        </>}

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '13px', color: 'var(--text-muted)' }}>
          {config?.password_auth_enabled ? <>
          Chưa có tài khoản?{' '}
          <Link to="/register" style={{ color: 'var(--accent-text-subtle)', fontWeight: '500', textDecoration: 'none' }}>
            Đăng ký
          </Link>
          </> : <span>Lần đầu tiếp tục với Google sẽ tạo tài khoản MailPulse AI cho bạn.</span>}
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

