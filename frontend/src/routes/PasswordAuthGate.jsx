import React from 'react'
import { Navigate } from 'react-router-dom'
import useAuthConfig from '../hooks/useAuthConfig'

export default function PasswordAuthGate({ children }) {
  const { config, configLoading, configError } = useAuthConfig()
  if (configLoading) return <p role="status">Đang tải cấu hình đăng nhập…</p>
  if (configError) return <p role="alert">{configError}</p>
  if (!config.password_auth_enabled) return <Navigate to="/login" replace />
  return children
}
