import api from './api'

export const connectedAccountService = {
  async getAccounts() {
    const res = await api.get('/connected-accounts')
    return res.data
  },

  async getAccount(accountId) {
    const res = await api.get(`/connected-accounts/${accountId}`)
    return res.data
  },

  async connectGoogle({ browser_nonce, code_challenge }) {
    const res = await api.post('/google/connect', { browser_nonce, code_challenge })
    return res.data
  },

  async completeGoogleConnect({ state, browser_nonce, code_verifier }) {
    const res = await api.post('/google/connect/complete', { state, browser_nonce, code_verifier })
    return res.data
  },

  async setDefault(accountId) {
    const res = await api.patch(`/connected-accounts/${accountId}/default`)
    return res.data
  },

  async setSync(accountId, syncEnabled) {
    const res = await api.patch(`/connected-accounts/${accountId}/sync`, {
      sync_enabled: syncEnabled,
    })
    return res.data
  },

  async disconnect(accountId) {
    const res = await api.delete(`/connected-accounts/${accountId}`)
    return res.data
  },

  async reconnect(accountId, { browser_nonce, code_challenge }) {
    const res = await api.post(`/connected-accounts/${accountId}/reconnect`, { browser_nonce, code_challenge })
    return res.data
  },
}

export default connectedAccountService
