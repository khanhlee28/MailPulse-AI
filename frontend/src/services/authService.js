import api from './api'

export const AuthService = {
  async register({ email, password, confirm_password, full_name, invite_code, accept_terms }) {
    const res = await api.post('/auth/register', {
      email,
      password,
      confirm_password,
      full_name,
      invite_code,
      accept_terms,
    })
    return res.data
  },

  async login({ email, password }) {
    const res = await api.post('/auth/login', { email, password })
    return res.data
  },

  async refresh(refreshToken) {
    const res = await api.post('/auth/refresh', { refresh_token: refreshToken })
    return res.data
  },

  async logout() {
    const refreshToken = localStorage.getItem('mailpulse_refresh_token')
    try {
      if (refreshToken) {
        await api.post('/auth/logout', { refresh_token: refreshToken })
      }
    } finally {
      localStorage.removeItem('mailpulse_access_token')
      localStorage.removeItem('mailpulse_refresh_token')
      localStorage.removeItem('mailpulse_user')
    }
  },

  async forgotPassword({ email }) {
    const res = await api.post('/auth/forgot-password', { email })
    return res.data
  },

  async resetPassword({ token, new_password, confirm_password }) {
    const res = await api.post('/auth/reset-password', {
      token,
      new_password,
      confirm_password,
    })
    return res.data
  },

  async changePassword({ current_password, new_password, confirm_password }) {
    const res = await api.post('/auth/change-password', {
      current_password,
      new_password,
      confirm_password,
    })
    return res.data
  },

  async getCurrentUser() {
    const res = await api.get('/users/me')
    return res.data
  },

  async updateProfile({ full_name, avatar_url }) {
    const res = await api.put('/users/me', { full_name, avatar_url })
    return res.data
  },

  async quickLogin() {
    const res = await api.post('/auth/quick-login')
    return res.data
  },

  async getGoogleLoginUrl({ browser_nonce, code_challenge }) {
    const res = await api.post('/google/login-url', { browser_nonce, code_challenge })
    return res.data
  },

  async completeGoogleLogin({ state, browser_nonce, code_verifier, invite_code, accept_terms }) {
    const res = await api.post('/auth/google-login/complete', {
      state,
      browser_nonce,
      code_verifier,
      invite_code,
      accept_terms,
    })
    return res.data
  },
}

export default AuthService
