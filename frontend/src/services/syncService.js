import { api } from './api'

export const syncService = {
  /**
   * Trigger initial full sync for a connected Gmail account.
   */
  async initialSync(accountId) {
    const response = await api.post(`/connected-accounts/${accountId}/sync/initial`)
    return response.data
  },

  /**
   * Trigger incremental sync for a connected Gmail account.
   */
  async incrementalSync(accountId) {
    const response = await api.post(`/connected-accounts/${accountId}/sync`)
    return response.data
  },

  /**
   * Get sync status and last sync time for a connected Gmail account.
   */
  async getSyncStatus(accountId) {
    const response = await api.get(`/connected-accounts/${accountId}/sync/status`)
    return response.data
  },
}
