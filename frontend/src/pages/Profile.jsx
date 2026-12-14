import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  User,
  Mail,
  Shield,
  KeyRound,
  LogOut,
  CheckCircle,
  AlertCircle,
  Save,
  Image,
  Clock,
  Check,
  Trash2,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import AIProcessingToggleCard from '../components/AIProcessingToggleCard'
import { betaService } from '../services/betaService'
import useAuthConfig from '../hooks/useAuthConfig'

export default function Profile() {
  const { user, updateProfile, changePassword, logout, clearLocalSession } = useAuth()
  const navigate = useNavigate()
  const { config: authConfig } = useAuthConfig()

  // Profile edit form state
  const [profileForm, setProfileForm] = useState({
    fullName: user?.full_name || '',
    avatarUrl: user?.avatar_url || '',
  })
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState(null)
  const [profileError, setProfileError] = useState('')

  // Password change form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState(null)
  const [passwordError, setPasswordError] = useState('')

  // Logout state
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isDeletingData, setIsDeletingData] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    setIsUpdatingProfile(true)
    setProfileMessage(null)
    setProfileError('')

    try {
      await updateProfile({
        full_name: profileForm.fullName,
        avatar_url: profileForm.avatarUrl,
      })
      setProfileMessage('Profile updated successfully!')
      setTimeout(() => setProfileMessage(null), 4000)
    } catch (err) {
      console.error('Update profile error:', err)
      const detail = err.response?.data?.detail
      setProfileError(typeof detail === 'string' ? detail : 'Failed to update profile.')
    } finally {
      setIsUpdatingProfile(false)
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()

    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.')
      return
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }

    setIsChangingPassword(true)
    setPasswordMessage(null)
    setPasswordError('')

    try {
      await changePassword({
        current_password: passwordForm.currentPassword,
        new_password: passwordForm.newPassword,
        confirm_password: passwordForm.confirmPassword,
      })
      clearLocalSession()
      navigate('/login', { replace: true, state: { notice: 'Mật khẩu đã đổi. Các phiên cũ đã bị thu hồi; vui lòng đăng nhập lại.' } })
    } catch (err) {
      const detail = err.response?.data?.detail
      setPasswordError(typeof detail === 'string' ? detail : 'Failed to change password.')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
      navigate('/login')
    } catch (err) {
      console.error('Logout error:', err)
      navigate('/login')
    } finally {
      setIsLoggingOut(false)
    }
  }

  const handleDeleteAccountAndData = async () => {
    const confirmed = window.confirm(
      'Thao tác này sẽ thu hồi quyền Google OAuth và xóa vĩnh viễn tài khoản cùng toàn bộ email đã đồng bộ, bản nháp, kết quả AI, consent và nhật ký của bạn. Không thể hoàn tác. Tiếp tục?'
    )
    if (!confirmed) return

    setIsDeletingData(true)
    setDeleteError('')
    try {
      await betaService.deleteMyData()
      clearLocalSession()
      navigate('/login', { replace: true })
    } catch (err) {
      const detail = err.response?.data?.detail
      setDeleteError(
        (typeof detail === 'object' ? detail.message : detail) ||
          'Không thể xóa tài khoản và dữ liệu. Vui lòng thử lại hoặc vào Cài đặt tài khoản.'
      )
    } finally {
      setIsDeletingData(false)
    }
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '36px 20px' }}>
      {/* Top Header Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '32px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            Account Settings
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
            Manage your personal profile, credentials and security
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <Link
            to="/inbox"
            className="btn btn-primary"
            style={{ padding: '8px 14px', fontSize: '13px' }}
          >
            📬 Go to Inbox
          </Link>
          <Link
            to="/settings/accounts"
            className="btn btn-secondary"
            style={{ padding: '8px 14px', fontSize: '13px' }}
          >
            <Mail size={16} /> Connected Accounts
          </Link>
          <button
            type="button"
            className="btn btn-danger"
            disabled={isLoggingOut}
            onClick={handleLogout}
            style={{ padding: '8px 14px', fontSize: '13px' }}
          >
            {isLoggingOut ? (
              'Signing out...'
            ) : (
              <>
                <LogOut size={16} /> Sign Out
              </>
            )}
          </button>
        </div>
      </div>

      {/* Prominent, standalone AI Opt-in control card */}
      <div style={{ marginBottom: '24px' }}>
        <AIProcessingToggleCard />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
        {/* Left Column: Profile Card & Information */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* User Overview Glass Panel */}
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #294b36 0%, #8ea17f 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#ffffff',
                  boxShadow: '0 4px 12px rgba(41, 75, 54, 0.22)',
                  overflow: 'hidden',
                }}
              >
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user?.full_name || 'Avatar'}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => {
                      e.target.style.display = 'none'
                    }}
                  />
                ) : (
                  (user?.full_name || user?.email || 'U')[0].toUpperCase()
                )}
              </div>

              <div>
                <h2 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-main)' }}>
                  {user?.full_name || 'MailPulse User'}
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Mail size={14} /> {user?.email}
                </p>
                <div style={{ marginTop: '8px', display: 'flex', gap: '6px' }}>
                  <span className="badge badge-success">Active</span>
                  <span className="badge badge-primary">Verified</span>
                </div>
              </div>
            </div>

            {/* Profile Update Form */}
            <form onSubmit={handleProfileSubmit}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Edit Profile
              </h3>

              {profileError && (
                <div className="alert alert-error">
                  <AlertCircle size={16} /> <span>{profileError}</span>
                </div>
              )}

              {profileMessage && (
                <div className="alert alert-success">
                  <CheckCircle size={16} /> <span>{profileMessage}</span>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="fullName">Full Name</label>
                <div className="input-with-icon">
                  <User className="left-icon" size={16} />
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    className="form-input"
                    placeholder="Enter your full name"
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="avatarUrl">Avatar URL</label>
                <div className="input-with-icon">
                  <Image className="left-icon" size={16} />
                  <input
                    id="avatarUrl"
                    name="avatarUrl"
                    type="url"
                    className="form-input"
                    placeholder="https://example.com/avatar.png"
                    value={profileForm.avatarUrl}
                    onChange={(e) => setProfileForm({ ...profileForm, avatarUrl: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={isUpdatingProfile}
                style={{ width: '100%', height: '40px', marginTop: '4px' }}
              >
                {isUpdatingProfile ? (
                  <>
                    <div className="spinner" style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%' }} />
                    Saving changes...
                  </>
                ) : (
                  <>
                    <Save size={16} /> Save Profile Changes
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Account Details Panel */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Account Metadata
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>User ID</span>
                <span style={{ fontFamily: 'monospace', color: 'var(--text-main)' }}>#{user?.id}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Registered Email</span>
                <span style={{ color: 'var(--text-main)' }}>{user?.email}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Account Created</span>
                <span style={{ color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} /> {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Security & Password */}
        <div>
          {authConfig?.password_auth_enabled ?
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: 'var(--accent-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-primary)',
                }}
              >
                <Shield size={20} />
              </div>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-main)' }}>Security</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Update your password credentials</p>
              </div>
            </div>

            {passwordError && (
              <div className="alert alert-error">
                <AlertCircle size={16} /> <span>{passwordError}</span>
              </div>
            )}

            {passwordMessage && (
              <div className="alert alert-success">
                <CheckCircle size={16} /> <span>{passwordMessage}</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="currentPassword">Current Password</label>
                <div className="input-with-icon">
                  <KeyRound className="left-icon" size={16} />
                  <input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="form-input"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="newPassword">New Password (min. 8 characters)</label>
                <div className="input-with-icon">
                  <KeyRound className="left-icon" size={16} />
                  <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    className="form-input"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="confirmNewPassword">Confirm New Password</label>
                <div className="input-with-icon">
                  <KeyRound className="left-icon" size={16} />
                  <input
                    id="confirmNewPassword"
                    name="confirmNewPassword"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    className="form-input"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-secondary"
                disabled={isChangingPassword}
                style={{ width: '100%', height: '40px', marginTop: '6px' }}
              >
                {isChangingPassword ? (
                  <>
                    <div className="spinner" style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%' }} />
                    Updating password...
                  </>
                ) : (
                  'Change Password'
                )}
              </button>
            </form>
          </div>
          : <div className="glass-panel" style={{ padding: '28px' }}>
            <h2>Bảo mật tài khoản Google</h2>
            <p>Bạn đăng nhập bằng Google. Hãy quản lý mật khẩu và xác minh hai bước trong tài khoản Google của bạn.</p>
          </div>}

          <div className="glass-panel" style={{ padding: '24px', marginTop: '24px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--danger-text)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Trash2 size={18} /> Xóa tài khoản &amp; Dữ liệu cá nhân
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: 1.55, marginBottom: '12px' }}>
              Thu hồi toàn bộ quyền truy cập Google OAuth đã liên kết và xóa khỏi cơ sở dữ liệu: tài khoản, hộp thư kết nối, email đã đồng bộ, bản nháp, kết quả phân tích AI, persona, consent và audit log (bảng lịch sử AI Opt-in được ẩn danh hóa). Xem chi tiết tại{' '}
              <Link to="/data-retention" style={{ color: 'var(--accent-primary)' }}>
                Lưu trữ &amp; Xóa dữ liệu
              </Link>.
            </p>
            {deleteError && (
              <div className="alert alert-error" style={{ marginBottom: '12px' }}>
                <AlertCircle size={16} /> <span>{deleteError}</span>
              </div>
            )}
            <button
              type="button"
              className="btn btn-danger"
              disabled={isDeletingData}
              onClick={handleDeleteAccountAndData}
              style={{ width: '100%', height: '40px' }}
            >
              <Trash2 size={16} />
              {isDeletingData ? 'Đang thu hồi và xóa dữ liệu…' : 'Ngắt kết nối Gmail & Xóa toàn bộ dữ liệu'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
