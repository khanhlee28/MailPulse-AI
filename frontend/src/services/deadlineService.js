import api from './api'

export const deadlineService = {
  /**
   * Fetch extracted deadlines with optional status and account filtering.
   */
  async getDeadlines(params = {}) {
    const res = await api.get('/deadlines', { params })
    return res.data
  },

  /**
   * Update the status of a deadline ('upcoming', 'overdue', 'completed').
   */
  async updateStatus(deadlineId, status) {
    const res = await api.patch(`/deadlines/${deadlineId}/status`, { status })
    return res.data
  },

  /**
   * Delete a deadline by ID.
   */
  async deleteDeadline(deadlineId) {
    const res = await api.delete(`/deadlines/${deadlineId}`)
    return res.data
  },
}

export default deadlineService
