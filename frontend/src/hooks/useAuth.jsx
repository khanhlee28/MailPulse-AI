import React, { createContext, useContext, useState, useEffect } from 'react'
import AuthService from '../services/authService'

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

  // Verify and fetch profile on app mount if token exists
  useEffect(() => {
    const initAuth = async () => {
      const urlParams = new URLSearchParams(window.location.search)
      if (import.meta.env.DEV && urlParams.get('demo') === '1' && !localStorage.getItem('mailpulse_access_token')) {
        try {
          const quickData = await AuthService.quickLogin()
          handleAuthSuccess(quickData)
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
        } catch (err) {
          console.error('Failed to load profile on mount:', err)
          localStorage.removeItem('mailpulse_access_token')
          localStorage.removeItem('mailpulse_refresh_token')
          localStorage.removeItem('mailpulse_user')
          setUser(null)
        }
      }
      setIsLoading(false)
    }

    initAuth()
  }, [])

  const handleAuthSuccess = (data) => {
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
  }

  const login = async ({ email, password }) => {
    const data = await AuthService.login({ email, password })
    handleAuthSuccess(data)
    return data
  }

  const quickLogin = async () => {
    const data = await AuthService.quickLogin()
    handleAuthSuccess(data)
    return data
  }

  const completeGoogleLogin = async (credentials) => {
    const data = await AuthService.completeGoogleLogin(credentials)
    handleAuthSuccess(data)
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
    handleAuthSuccess(data)
    return data
  }

  const logout = async () => {
    try {
      await AuthService.logout()
    } finally {
      setUser(null)
    }
  }

  const updateProfile = async ({ full_name, avatar_url }) => {
    const updated = await AuthService.updateProfile({ full_name, avatar_url })
    setUser(updated)
    localStorage.setItem('mailpulse_user', JSON.stringify(updated))
    return updated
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

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    quickLogin,
    completeGoogleLogin,
    register,
    logout,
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
