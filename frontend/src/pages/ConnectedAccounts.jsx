import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Mail,
  Plus,
  Star,
  RefreshCw,
  Trash2,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
} from 'lucide-react'
import connectedAccountService from '../services/connectedAccountService'
import { syncService } from '../services/syncService'
import { consumeOAuthProof, createOAuthProof, storeOAuthProof } from '../utils/oauth'
import BetaConsentModal from '../components/BetaConsentModal'
import AIProcessingToggleCard from '../components/AIProcessingToggleCard'
import { betaService } from '../services/betaService'
import { useAuth } from '../hooks/useAuth'

export default function ConnectedAccounts() {
  const navigate = useNavigate()
  const { clearLocalSession } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [accounts, setAccounts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isConnecting, setIsConnecting] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState(null)
  const [notification, setNotification] = useState(null)
  const [betaStatus, setBetaStatus] = useState(null)
  const [betaStatusLoading, setBetaStatusLoading] = useState(true)
  const [gmailIntegrationEnabled, setGmailIntegrationEnabled] = useState(false)
  const [showConsentModal, setShowConsentModal] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackSending, setFeedbackSending] = useState(false)
  const [deletingBetaData, setDeletingBetaData] = useState(false)
  const oauthCallbackHandled = useRef(false)

  const fetchAccounts = async () => {
    setIsLoading(true)
    try {
      const data = await connectedAccountService.getAccounts()
      setAccounts(data)
    } catch (err) {
      console.error('Failed to load accounts:', err)
      setNotification({
        type: 'error',
        message: 'Failed to load connected Gmail accounts.',
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchAccounts()
    betaService.getConsentStatus()
      .then((status) => {
        setBetaStatus(status)
        setGmailIntegrationEnabled(status.disclosure?.gmail_integration_enabled !== false)
      })
      .catch((err) => {
        console.error('Failed to load Private Beta status:', err)
        setNotification({
          type: 'error',
          message: err.response?.data?.detail || 'Không thể xác minh trạng thái Private Beta.',
        })
      })
      .finally(() => setBetaStatusLoading(false))
  }, [])

  useEffect(() => {
    const googleStatus = searchParams.get('google')
    const googleState = searchParams.get('google_state')
    const googleError = searchParams.get('google_error')

    if (googleStatus === 'complete' && googleState && !oauthCallbackHandled.current) {
      oauthCallbackHandled.current = true
      setSearchParams(new URLSearchParams(), { replace: true })
      const proof = consumeOAuthProof('connect', googleState)
      if (!proof) {
        setNotification({
          type: 'error',
          message: 'Không tìm thấy phiên trình duyệt ban đầu. Hãy bắt đầu kết nối Gmail lại.',
        })
        return
      }

      connectedAccountService.completeGoogleConnect({
        state: googleState,
        browser_nonce: proof.browser_nonce,
        code_verifier: proof.code_verifier,
      })
        .then(() => {
          setNotification({ type: 'success', message: 'Đã kết nối Gmail thành công.' })
          return fetchAccounts()
        })
        .catch((err) => {
          console.error('Failed to complete Google OAuth:', err)
          setNotification({
            type: 'error',
            message: err.response?.data?.detail || 'Không thể hoàn tất kết nối Gmail. Hãy thử lại.',
          })
        })
    } else if (googleError) {
      const errorMessages = {
        consent_denied: 'Bạn đã hủy hoặc từ chối quyền truy cập Google.',
        invalid_or_expired_state: 'Phiên Google đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.',
      }
      setNotification({
        type: 'error',
        message: errorMessages[googleError] || 'Kết nối Google thất bại. Vui lòng thử lại.',
      })
      setSearchParams(new URLSearchParams(), { replace: true })
    }
  }, [searchParams, setSearchParams])

  const startGoogleConnect = async () => {
    setIsConnecting(true)
    setNotification(null)
    try {
      const proof = await createOAuthProof()
      const { authorization_url, state } = await connectedAccountService.connectGoogle(proof)
      if (authorization_url) {
        storeOAuthProof('connect', state, proof)
        window.location.href = authorization_url
        return true
      } else {
        throw new Error('No authorization URL returned')
      }
    } catch (err) {
      console.error('Failed to initiate Google OAuth:', err)
      setNotification({
        type: 'error',
        message: 'Could not initialize Google OAuth. Please check backend configuration.',
      })
      setIsConnecting(false)
      return false
    }
  }

  const handleConnectGmail = async () => {
    if (betaStatusLoading || !betaStatus) {
      setNotification({
        type: 'error',
        message: 'Chưa xác minh được quyền tham gia Private Beta. Vui lòng tải lại trang.',
      })
      return
    }
    if (betaStatus.consent_required && !betaStatus.has_consent) {
      setShowConsentModal(true)
      return
    }
    await startGoogleConnect()
  }

  const handleConsentContinue = async () => {
    const started = await startGoogleConnect()
    if (started) setShowConsentModal(false)
  }

  const handleSubmitFeedback = async (event) => {
    event.preventDefault()
    if (!feedbackText.trim() || feedbackSending) return
    setFeedbackSending(true)
    try {
      await betaService.submitFeedback({
        message: feedbackText.trim(),
        page_path: window.location.pathname,
      })
      setFeedbackText('')
      setFeedbackOpen(false)
      setNotification({ type: 'success', message: 'Cảm ơn bạn đã gửi phản hồi Beta.' })
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.detail || 'Không gửi được phản hồi. Vui lòng thử lại.',
      })
    } finally {
      setFeedbackSending(false)
    }
  }

  const handleDeleteBetaData = async () => {
    const confirmed = window.confirm(
      'Thao tác này sẽ thu hồi quyền Google và xóa tài khoản cùng toàn bộ dữ liệu thử nghiệm của bạn. Không thể hoàn tác. Tiếp tục?'
    )
    if (!confirmed) return

    setDeletingBetaData(true)
    try {
      await betaService.deleteMyData()
      clearLocalSession()
      navigate('/login', { replace: true })
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.detail || 'Không thể xóa dữ liệu Beta. Vui lòng liên hệ quản trị viên.',
      })
    } finally {
      setDeletingBetaData(false)
    }
  }

  const handleSetDefault = async (accountId) => {
    setActionLoadingId(accountId)
    try {
      await connectedAccountService.setDefault(accountId)
      setNotification({
        type: 'success',
        message: 'Primary default account updated successfully.',
      })
      await fetchAccounts()
    } catch (err) {
      console.error('Failed to set default account:', err)
      setNotification({
        type: 'error',
        message: 'Failed to set default account.',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleToggleSync = async (accountId, currentSync) => {
    setActionLoadingId(accountId)
    try {
      await connectedAccountService.setSync(accountId, !currentSync)
      setNotification({
        type: 'success',
        message: `Sync ${!currentSync ? 'enabled' : 'paused'} successfully.`,
      })
      await fetchAccounts()
    } catch (err) {
      console.error('Failed to toggle sync:', err)
      setNotification({
        type: 'error',
        message: 'Failed to update sync state.',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleDisconnect = async (account) => {
    const confirmed = window.confirm(
      `Are you sure you want to disconnect ${account.email_address}? MailPulse AI will revoke access to this Gmail inbox.`
    )
    if (!confirmed) return

    setActionLoadingId(account.id)
    try {
      await connectedAccountService.disconnect(account.id)
      setNotification({
        type: 'success',
        message: `Disconnected ${account.email_address} successfully.`,
      })
      await fetchAccounts()
    } catch (err) {
      console.error('Failed to disconnect account:', err)
      setNotification({
        type: 'error',
        message: 'Failed to disconnect account.',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleReconnect = async (accountId) => {
    setActionLoadingId(accountId)
    try {
      const proof = await createOAuthProof()
      const { authorization_url, state } = await connectedAccountService.reconnect(accountId, proof)
      if (authorization_url) {
        storeOAuthProof('connect', state, proof)
        window.location.href = authorization_url
      }
    } catch (err) {
      console.error('Failed to reconnect:', err)
      setNotification({
        type: 'error',
        message: 'Could not initialize reconnection flow.',
      })
      setActionLoadingId(null)
    }
  }

  const handleSyncAccount = async (accountId) => {
    setActionLoadingId(accountId)
    try {
      const res = await syncService.incrementalSync(accountId)
      setNotification({
        type: 'success',
        message: `Synced ${res.synced_messages || 0} messages successfully!`,
      })
    } catch (err) {
      console.error('Failed to sync account:', err)
      setNotification({
        type: 'error',
        message: err.response?.data?.detail || 'Sync failed for this account.',
      })
    } finally {
      setActionLoadingId(null)
    }
  }

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '36px 20px' }}>
      {/* Top Header Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '28px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <Link
            to="/inbox"
            className="btn btn-secondary"
            style={{ padding: '8px 12px', fontSize: '13px' }}
          >
            📬 Inbox
          </Link>
          <Link
            to="/profile"
            className="btn btn-secondary"
            style={{ padding: '8px 12px', fontSize: '13px' }}
          >
            <ArrowLeft size={16} /> Profile
          </Link>
          <div>
            <h1 style={{ fontSize: '26px', fontWeight: '800', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              Connected Accounts
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
              Manage multiple Gmail inboxes connected to your MailPulse account
            </p>
          </div>
        </div>

        {gmailIntegrationEnabled && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={isConnecting || betaStatusLoading || !betaStatus}
            onClick={handleConnectGmail}
            style={{ height: '40px', padding: '0 18px', gap: '8px' }}
          >
            {isConnecting ? (
              <>
                <div
                  className="spinner"
                  style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%' }}
                />
                Connecting...
              </>
            ) : (
              <>
                <Plus size={16} />
                {accounts.length > 0 ? 'Connect Another Gmail' : 'Connect Gmail'}
              </>
            )}
          </button>
        )}
      </div>

      {/* Standalone AI Processing Opt-in Toggle (strictly separated from Gmail Connect / Disconnect) */}
      <div style={{ marginBottom: '20px' }}>
        <AIProcessingToggleCard />
      </div>

      {!betaStatusLoading && betaStatus && !gmailIntegrationEnabled && (
        <div className="beta-tools-card" role="status" style={{ marginBottom: '20px' }}>
          Gmail integration is disabled for this deployment. No Gmail account can be connected here.
        </div>
      )}

      {betaStatus?.consent_required && (
        <div className="beta-tools-card">
          <div className="beta-tools-card__header">
            <div>
              <span className="beta-status-badge">PRIVATE BETA</span>
              <strong> AI: {betaStatus.disclosure.ai_provider}</strong>
              <span>
                {betaStatus.disclosure.ai_status === 'disabled'
                  ? ' — đang tắt'
                  : betaStatus.disclosure.ai_status === 'configured_not_health_checked'
                  ? ' — đã cấu hình, chưa kiểm chứng runtime'
                  : ''}
              </span>
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => setFeedbackOpen((open) => !open)}>
              Báo lỗi / Góp ý Beta
            </button>
          </div>
          {feedbackOpen && (
            <form onSubmit={handleSubmitFeedback} className="beta-feedback-form">
              <label htmlFor="beta-feedback-message">Mô tả lỗi hoặc góp ý</label>
              <textarea
                id="beta-feedback-message"
                value={feedbackText}
                onChange={(event) => setFeedbackText(event.target.value)}
                maxLength={4000}
                required
                rows={4}
              />
              <button type="submit" className="btn btn-primary" disabled={feedbackSending || !feedbackText.trim()}>
                {feedbackSending ? 'Đang gửi…' : 'Gửi phản hồi'}
              </button>
            </form>
          )}
          <button
            type="button"
            className="btn btn-danger beta-delete-data-button"
            onClick={handleDeleteBetaData}
            disabled={deletingBetaData}
          >
            {deletingBetaData ? 'Đang thu hồi và xóa dữ liệu…' : 'Ngắt kết nối Gmail & Xóa toàn bộ dữ liệu thử nghiệm'}
          </button>
        </div>
      )}

      {/* Notification banner */}
      {notification && (
        <div className={`alert ${notification.type === 'success' ? 'alert-success' : 'alert-error'} animate-fade-in`}>
          {notification.type === 'success' ? (
            <CheckCircle size={18} style={{ flexShrink: 0 }} />
          ) : (
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
          )}
          <span style={{ flex: 1 }}>{notification.message}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: '0 4px', fontSize: '16px' }}
          >
            ×
          </button>
        </div>
      )}

      {/* Security Info Card */}
      <div
        className="glass-panel"
        style={{
          padding: '16px 20px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'var(--accent-subtle)',
          borderColor: 'var(--accent-border)',
        }}
      >
        <ShieldCheck size={22} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>Zero Token Exposure:</strong> All Google OAuth tokens are AES-encrypted with Fernet at rest. Access tokens are kept strictly in backend isolation and never exposed to the browser.
        </div>
      </div>

      {/* Main Accounts List */}
      {isLoading ? (
        <div className="glass-panel" style={{ padding: '48px', textAlign: 'center' }}>
          <div
            className="spinner"
            style={{ width: '32px', height: '32px', border: '3px solid var(--accent-subtle)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', margin: '0 auto 16px auto' }}
          />
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading connected Gmail accounts...</p>
        </div>
      ) : accounts.length === 0 ? (
        <div className="glass-panel animate-fade-in" style={{ padding: '60px 24px', textAlign: 'center' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '20px',
              boxShadow: '0 8px 20px rgba(239, 68, 68, 0.25)',
            }}
          >
            <Mail size={32} color="#ffffff" />
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-main)', marginBottom: '8px' }}>
            No Gmail Accounts Connected
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', maxWidth: '440px', margin: '0 auto 28px auto' }}>
            Link your personal, work, or school Gmail accounts to MailPulse AI. You can connect and manage multiple inboxes from one place.
          </p>
          {gmailIntegrationEnabled && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={isConnecting || betaStatusLoading || !betaStatus}
              onClick={handleConnectGmail}
              style={{ padding: '10px 24px', fontSize: '14px' }}
            >
              <Plus size={18} /> Connect Your First Gmail
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {accounts.map((acc) => {
            const isProcessing = actionLoadingId === acc.id
            const isConnected = acc.connection_status === 'connected' && acc.is_active

            return (
              <div
                key={acc.id}
                className="glass-panel animate-fade-in"
                style={{
                  padding: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '20px',
                  borderColor: acc.is_default ? 'var(--accent-border)' : 'var(--border-color)',
                  background: acc.is_default ? 'var(--accent-subtle)' : 'var(--bg-card)',
                }}
              >
                {/* Account Details */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: '280px' }}>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #ef4444 0%, #ea4335 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                      boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)',
                      flexShrink: 0,
                    }}
                  >
                    <Mail size={24} />
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-main)', margin: 0 }}>
                        {acc.email_address}
                      </h3>
                      {acc.is_default && (
                        <span className="badge badge-primary" style={{ gap: '4px' }}>
                          <Star size={10} fill="var(--accent-primary)" /> Default
                        </span>
                      )}
                      <span
                        className={`badge ${
                          isConnected ? 'badge-success' : 'badge-warning'
                        }`}
                      >
                        {acc.connection_status}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px', fontSize: '12px', color: 'var(--text-muted)' }}>
                      <span>{acc.account_name || 'Google Account'}</span>
                      <span>•</span>
                      <span>ID #{acc.id}</span>
                      <span>•</span>
                      <span>
                        Sync: <strong style={{ color: acc.sync_enabled ? '#10b981' : '#f59e0b' }}>{acc.sync_enabled ? 'Enabled' : 'Paused'}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Account Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {/* Sync Toggle */}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={isProcessing || !isConnected}
                    onClick={() => handleToggleSync(acc.id, acc.sync_enabled)}
                    title={acc.sync_enabled ? 'Pause email sync' : 'Resume email sync'}
                    style={{ fontSize: '13px', padding: '6px 12px' }}
                  >
                    {acc.sync_enabled ? (
                      <>
                        <ToggleRight size={18} color="#10b981" /> Syncing
                      </>
                    ) : (
                      <>
                        <ToggleLeft size={18} color="#f59e0b" /> Paused
                      </>
                    )}
                  </button>

                  {/* Sync Now */}
                  {isConnected && acc.sync_enabled && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={isProcessing}
                      onClick={() => handleSyncAccount(acc.id)}
                      style={{ fontSize: '13px', padding: '6px 12px' }}
                      title="Sync this Gmail account now"
                    >
                      <RefreshCw size={14} className={isProcessing ? 'animate-spin' : ''} /> Sync Now
                    </button>
                  )}

                  {/* Set as Default */}
                  {!acc.is_default && isConnected && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={isProcessing}
                      onClick={() => handleSetDefault(acc.id)}
                      style={{ fontSize: '13px', padding: '6px 12px' }}
                    >
                      <Star size={14} /> Make Default
                    </button>
                  )}

                  {/* Reconnect if disconnected or error */}
                  {!isConnected && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isProcessing}
                      onClick={() => handleReconnect(acc.id)}
                      style={{ fontSize: '13px', padding: '6px 12px' }}
                    >
                      <RefreshCw size={14} /> Reconnect
                    </button>
                  )}

                  {/* Disconnect */}
                  {isConnected && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={isProcessing}
                      onClick={() => handleDisconnect(acc)}
                      style={{ fontSize: '13px', padding: '6px 12px' }}
                    >
                      <Trash2 size={14} /> Disconnect
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {showConsentModal && betaStatus && (
        <BetaConsentModal
          disclosure={betaStatus.disclosure}
          policyVersion={betaStatus.policy_version}
          onClose={() => setShowConsentModal(false)}
          onContinue={handleConsentContinue}
        />
      )}
    </div>
  )
}
