import api from './api'

export const analysisService = {
  /**
   * Run AI analysis on a single email message.
   */
  async analyzeEmail(messageId, force = false) {
    const res = await api.post(`/emails/${messageId}/analyze`, null, {
      params: { force },
    })
    return res.data
  },

  /**
   * Run batch AI analysis on multiple email messages (max 20).
   */
  async analyzeBatch(messageIds, force = false) {
    const res = await api.post('/emails/analyze-batch', {
      message_ids: messageIds,
      force,
    })
    return res.data
  },

  /**
   * Get existing AI analysis for an email message.
   */
  async getEmailAnalysis(messageId) {
    const res = await api.get(`/emails/${messageId}/analysis`)
    return res.data
  },

  /**
   * Get aggregated intelligence counts for dashboard summary.
   */
  async getDashboardSummary() {
    const res = await api.get('/dashboard/summary')
    return res.data
  },
}

export default analysisService
