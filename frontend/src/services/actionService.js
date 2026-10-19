import api from './api'

export const actionService = {
  /**
   * Fetch extracted action items with optional status and account filtering.
   */
  async getActions(params = {}) {
    const res = await api.get('/actions', { params })
    return res.data
  },

  /**
   * Update the status of an action item ('pending', 'in_progress', 'completed').
   */
  async updateStatus(actionId, status) {
    const res = await api.patch(`/actions/${actionId}/status`, { status })
    return res.data
  },

  /**
   * Delete an action item by ID.
   */
  async deleteAction(actionId) {
    const res = await api.delete(`/actions/${actionId}`)
    return res.data
  },
}

export default actionService
