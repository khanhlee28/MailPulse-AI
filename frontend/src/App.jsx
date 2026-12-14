import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './hooks/useAuth'
import { ThemeProvider } from './context/ThemeContext'
import ProtectedRoute from './routes/ProtectedRoute'
import PasswordAuthGate from './routes/PasswordAuthGate'
import AppShell from './layouts/AppShell'

const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Profile = lazy(() => import('./pages/Profile'))
const ConnectedAccounts = lazy(() => import('./pages/ConnectedAccounts'))
const Inbox = lazy(() => import('./pages/Inbox'))
const EmailDetail = lazy(() => import('./pages/EmailDetail'))
const Actions = lazy(() => import('./pages/Actions'))
const Deadlines = lazy(() => import('./pages/Deadlines'))
const Compose = lazy(() => import('./pages/Compose'))
const Drafts = lazy(() => import('./pages/Drafts'))
const Personas = lazy(() => import('./pages/Personas'))
const Landing = lazy(() => import('./pages/Landing'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const TermsOfService = lazy(() => import('./pages/TermsOfService'))
const AiPolicy = lazy(() => import('./pages/AiPolicy'))
const Subprocessors = lazy(() => import('./pages/Subprocessors'))
const DataRetention = lazy(() => import('./pages/DataRetention'))
const SecurityIncident = lazy(() => import('./pages/SecurityIncident'))
const CookiePolicy = lazy(() => import('./pages/CookiePolicy'))
const AccountDeletion = lazy(() => import('./pages/AccountDeletion'))

function PageLoading() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      <span className="route-loading__spinner" aria-hidden="true" />
      <span>Đang tải trang…</span>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Suspense fallback={<PageLoading />}>
          <Routes>
            {/* Public Marketing & Auth Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/landing" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<PasswordAuthGate><Register /></PasswordAuthGate>} />
            <Route path="/forgot-password" element={<PasswordAuthGate><ForgotPassword /></PasswordAuthGate>} />
            <Route path="/reset-password" element={<PasswordAuthGate><ResetPassword /></PasswordAuthGate>} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/security" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/ai-policy" element={<AiPolicy />} />
            <Route path="/subprocessors" element={<Subprocessors />} />
            <Route path="/data-retention" element={<DataRetention />} />
            <Route path="/security-incident" element={<SecurityIncident />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />
            <Route path="/account-deletion" element={<AccountDeletion />} />

            {/* Protected SaaS Workspace Routes wrapped in unified AppShell */}
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/inbox" element={<Inbox />} />
              <Route path="/emails/:messageId" element={<EmailDetail />} />
              <Route path="/actions" element={<Actions />} />
              <Route path="/deadlines" element={<Deadlines />} />
              <Route path="/compose" element={<Compose />} />
              <Route path="/drafts" element={<Drafts />} />
              <Route path="/personas" element={<Personas />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings/accounts" element={<ConnectedAccounts />} />
              <Route path="/accounts" element={<ConnectedAccounts />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
