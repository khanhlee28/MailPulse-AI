import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import AuthService from '../services/authService'
import { betaService } from '../services/betaService'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('mailpulse_user')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })
  const [isLoading, setIsLoading] = useState(true)
  const [betaStatus, setBetaStatus] = useState(null)

  const refreshBetaStatus = useCallback(async () => {
    const token = localStorage.getItem('mailpulse_access_token')
    if (!token) {
      setBetaStatus(null)
      return null
    }
    try {
      const status = await betaService.getConsentStatus()
      setBetaStatus(status)
      return status
    } catch {
      return null
    }
  }, [])

  // Verify and fetch profile on app mount if token exists
  useEffect(() => {
    const initAuth = async () => {
      const urlParams = new URLSearchParams(window.location.search)
      if (import.meta.env.DEV && urlParams.get('demo') === '1' && !localStorage.getItem('mailpulse_access_token')) {
        try {
          const quickData = await AuthService.quickLogin()
          await handleAuthSuccess(quickData)
          setIsLoading(false)
          return
        } catch (err) {
          console.error('Auto demo login failed:', err)
        }
      }

      const token = localStorage.getItem('mailpulse_access_token')
      if (token) {
        try {
          const profile = await AuthService.getCurrentUser()
          setUser(profile)
          localStorage.setItem('mailpulse_user', JSON.stringify(profile))
          await refreshBetaStatus()
        } catch (err) {
          console.error('Failed to load profile on mount:', err)
          localStorage.removeItem('mailpulse_access_token')
          localStorage.removeItem('mailpulse_refresh_token')
          localStorage.removeItem('mailpulse_user')
          setUser(null)
          setBetaStatus(null)
        }
      }
      setIsLoading(false)
    }

    initAuth()
  }, [refreshBetaStatus])

  const handleAuthSuccess = async (data) => {
    if (data.access_token) {
      localStorage.setItem('mailpulse_access_token', data.access_token)
    }
    if (data.refresh_token) {
      localStorage.setItem('mailpulse_refresh_token', data.refresh_token)
    }
    if (data.user) {
      setUser(data.user)
      localStorage.setItem('mailpulse_user', JSON.stringify(data.user))
    }
    await refreshBetaStatus()
  }

  const login = async ({ email, password }) => {
    const data = await AuthService.login({ email, password })
    await handleAuthSuccess(data)
    return data
  }

  const quickLogin = async () => {
    const data = await AuthService.quickLogin()
    await handleAuthSuccess(data)
    return data
  }

  const completeGoogleLogin = async (credentials) => {
    const data = await AuthService.completeGoogleLogin(credentials)
    await handleAuthSuccess(data)
    return data
  }

  const register = async ({ email, password, confirm_password, full_name, invite_code }) => {
    const data = await AuthService.register({
      email,
      password,
      confirm_password,
      full_name,
      invite_code,
    })
    await handleAuthSuccess(data)
    return data
  }

  const logout = async () => {
    try {
      await AuthService.logout()
    } finally {
      setUser(null)
      setBetaStatus(null)
    }
  }

  const clearLocalSession = useCallback(() => {
    localStorage.removeItem('mailpulse_access_token')
    localStorage.removeItem('mailpulse_refresh_token')
    localStorage.removeItem('mailpulse_user')
    setUser(null)
    setBetaStatus(null)
  }, [])

  const updateProfile = async ({ full_name, avatar_url }) => {
    const updated = await AuthService.updateProfile({ full_name, avatar_url })
    setUser(updated)
    localStorage.setItem('mailpulse_user', JSON.stringify(updated))
    return updated
  }

  const acceptBetaConsent = async () => {
    const status = await betaService.acceptConsent()
    setBetaStatus(status)
    return status
  }

  const setAiProcessingConsent = async (enabled, policyVersion) => {
    const targetVersion = policyVersion || betaStatus?.ai_policy_version || 'v1.0'
    const result = await betaService.setAiProcessingConsent(enabled, targetVersion)
    setUser((prev) => {
      if (!prev) return prev
      const next = { ...prev, ai_processing_enabled: Boolean(result.enabled) }
      localStorage.setItem('mailpulse_user', JSON.stringify(next))
      return next
    })
    setBetaStatus((prev) =>
      prev
        ? {
            ...prev,
            ai_processing_enabled: Boolean(result.enabled),
            ai_consent_changed_at: result.changed_at,
          }
        : prev
    )
    return result
  }

  const changePassword = async ({ current_password, new_password, confirm_password }) => {
    return await AuthService.changePassword({
      current_password,
      new_password,
      confirm_password,
    })
  }

  const forgotPassword = async ({ email }) => {
    return await AuthService.forgotPassword({ email })
  }

  const resetPassword = async ({ token, new_password, confirm_password }) => {
    return await AuthService.resetPassword({
      token,
      new_password,
      confirm_password,
    })
  }

  const aiProcessingEnabled = Boolean(
    betaStatus?.ai_processing_enabled ?? user?.ai_processing_enabled ?? false
  )

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    betaStatus,
    aiProcessingEnabled,
    refreshBetaStatus,
    acceptBetaConsent,
    setAiProcessingConsent,
    login,
    quickLogin,
    completeGoogleLogin,
    register,
    logout,
    clearLocalSession,
    updateProfile,
    changePassword,
    forgotPassword,
    resetPassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default useAuth
