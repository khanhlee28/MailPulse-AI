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

  async connectGoogle() {
    const res = await api.get('/google/connect')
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

  async reconnect(accountId) {
    const res = await api.post(`/connected-accounts/${accountId}/reconnect`)
    return res.data
  },
}

export default connectedAccountService
